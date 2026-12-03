// Find similar: the matcher, and nothing else.
//
// data/similar.json carries every tagged record plus the vocabulary and the
// group weights from build_similar.py. This turns a tag object (pasted from a
// chat, or produced anywhere else) into ranked rows. It has no DOM code, so it
// runs under node for tests as well as in the page.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Similar = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const LIST_LIMIT = { place: 3, light: 3, weather: 2, mood: 3, colors: 5 };

  function squeeze(value) {
    return String(value == null ? "" : value)
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  // One value, clamped to the vocabulary. Mirrors clean_row() in tag_images.py:
  // a hyphen or a plural should not throw away a usable tag. "close-up" is a
  // vocabulary word, so hyphens survive unless the spaced form is the match.
  function normalize(value, vocab, aliases) {
    let v = squeeze(value);
    if (!v) return "";
    if (vocab.indexOf(v) >= 0) return v;
    const spaced = v.replace(/[\s\-_]+/g, " ").trim();
    if (vocab.indexOf(spaced) >= 0) return spaced;
    const hyphen = spaced.replace(/ /g, "-");
    if (vocab.indexOf(hyphen) >= 0) return hyphen;
    const aliased = (aliases && (aliases[v] || aliases[spaced])) || spaced;
    if (vocab.indexOf(aliased) >= 0) return aliased;
    if (vocab.indexOf(aliased + "s") >= 0) return aliased + "s";
    return "";
  }

  // Models wrap JSON in fences, prefix a sentence, or answer with a one-element
  // array. Take the first balanced object and let JSON.parse do the rest.
  function extract(text) {
    const start = text.search(/[{[]/);
    if (start < 0) return null;
    const open = text[start];
    const close = open === "{" ? "}" : "]";
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < text.length; i += 1) {
      const c = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (c === "\\") escaped = true;
        else if (c === '"') inString = false;
        continue;
      }
      if (c === '"') inString = true;
      else if (c === open) depth += 1;
      else if (c === close) {
        depth -= 1;
        if (depth === 0) return text.slice(start, i + 1);
      }
    }
    return null;
  }

  function parse(text) {
    const raw = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    if (!raw) throw new Error("Nothing pasted yet");
    let value = null;
    try {
      value = JSON.parse(raw);
    } catch {
      const candidate = extract(raw);
      if (!candidate) throw new Error("No JSON object in that text");
      value = JSON.parse(candidate);
    }
    if (Array.isArray(value)) value = value[0];
    if (!value || typeof value !== "object") throw new Error("That JSON is not an object");
    if (value.tags && typeof value.tags === "object" && !Array.isArray(value.tags)) value = value.tags;
    return value;
  }

  function queryValues(data, tags) {
    const out = {};
    const skip = data.query_skip || {};
    for (const facet of data.facets) {
      const vocab = data.vocab[facet] || [];
      const raw = tags[facet];
      const values = Array.isArray(raw) ? raw : raw ? [raw] : [];
      const limit = LIST_LIMIT[facet] || 1;
      const seen = new Set();
      const clean = [];
      for (const value of values) {
        const v = normalize(value, vocab, data.aliases && data.aliases[facet]);
        if (!v || data.empty.indexOf(v) >= 0) continue;
        if ((skip[facet] || []).indexOf(v) >= 0) continue;
        if (seen.has(v)) continue;
        seen.add(v);
        clean.push(v);
        if (clean.length >= limit) break;
      }
      if (clean.length) out[facet] = clean;
    }
    return out;
  }

  // Everything a query does not change, resolved once: each record's facets as
  // vocabulary ids, the rarity weight of every id, and each group's denominator.
  function build(data) {
    const entries = Object.entries(data.items);
    const at = {};
    data.facets.forEach((facet, i) => { at[facet] = i; });
    const total = Math.max(entries.length, 1);

    const valueId = [];
    const weight = [];
    const idValue = [];
    const cover = {};
    data.facets.forEach((facet, i) => {
      const counts = new Map();
      for (const [, entry] of entries) {
        const values = entry[0][i];
        if (values.length) cover[facet] = (cover[facet] || 0) + 1;
        for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
      }
      const ids = new Map();
      const values = [];
      const weights = [];
      for (const [value, count] of counts) {
        ids.set(value, values.length);
        values.push(value);
        weights.push(Math.log(1 + total / count));
      }
      valueId.push(ids);
      weight.push(weights);
      idValue.push(values);
    });

    const ids = new Array(entries.length);
    for (let i = 0; i < entries.length; i += 1) {
      const facets = entries[i][1][0];
      const row = new Array(facets.length);
      for (let f = 0; f < facets.length; f += 1) {
        const list = facets[f];
        const map = valueId[f];
        const rowIds = new Array(list.length);
        for (let v = 0; v < list.length; v += 1) rowIds[v] = map.get(list[v]);
        row[f] = rowIds;
      }
      ids[i] = row;
    }

    return { data, entries, at, ids, valueId, weight, idValue, cover, total };
  }

  function prep(index, tags) {
    const data = index.data;
    const qvals = queryValues(data, tags);
    const groups = [];
    for (const group of data.groups) {
      const facets = [];
      let den = 0;
      for (const [facet, facetWeight] of group.facets) {
        const values = qvals[facet];
        if (!values) continue;
        const idMap = index.valueId[index.at[facet]];
        const weights = index.weight[index.at[facet]];
        const wanted = [];
        for (const value of values) {
          const id = idMap.get(value);
          if (id === undefined) continue;
          const w = weights[id];
          wanted.push({ id, value, weight: w });
          den += facetWeight * w;
        }
        if (wanted.length) facets.push({ at: index.at[facet], facetWeight, wanted });
      }
      if (den) groups.push({ group, facets, den, weight: group.weight });
    }
    return { qvals, groups };
  }

  function linkFor(key, lib) {
    if (key.startsWith("skin:")) {
      const parts = key.split(":");
      const p = new URLSearchParams({ game: parts[1], champ: parts[2], skin: parts.slice(3).join(":") });
      return "?" + p.toString();
    }
    const p = new URLSearchParams({ game: lib || "ref", r: key });
    return "?" + p.toString();
  }

  function itemFor(index, i, why) {
    const key = index.entries[i][0];
    const entry = index.entries[i][1];
    // The catalogue stores the library on the row: a game still needs to open
    // on its own board, not whichever board happened to be first.
    const lib = entry[5] || (key.startsWith("skin:") ? key.split(":")[1] : "ref");
    return {
      key,
      label: entry[1],
      img: entry[2],
      thumb: entry[3],
      lib,
      open: linkFor(key, lib),
      why: why.slice(0, 4),
    };
  }

  function rank(index, tags, limit) {
    const data = index.data;
    const { qvals, groups } = prep(index, tags);
    const n = index.entries.length;
    const groupScore = groups.map(() => new Float32Array(n));
    const overall = new Float32Array(n);
    let overallDen = 0;

    for (let g = 0; g < groups.length; g += 1) {
      const spec = groups[g];
      overallDen += spec.weight * spec.den;
      const scores = groupScore[g];
      for (let i = 0; i < n; i += 1) {
        const row = index.ids[i];
        let num = 0;
        for (let f = 0; f < spec.facets.length; f += 1) {
          const facet = spec.facets[f];
          const values = row[facet.at];
          for (let v = 0; v < facet.wanted.length; v += 1) {
            const want = facet.wanted[v];
            if (values.indexOf(want.id) >= 0) num += facet.facetWeight * want.weight;
          }
        }
        if (!num) continue;
        scores[i] = num / spec.den;
        overall[i] += spec.weight * num;
      }
    }

    if (overallDen) {
      for (let i = 0; i < n; i += 1) overall[i] /= overallDen;
    }

    const seen = new Map();
    const cap = data.per_source;
    const sourceOf = (i) => index.entries[i][1][4];
    const take = (candidates) => {
      candidates.sort((a, b) => groupScore[a.g][a.i] - groupScore[b.g][b.i] || overall[a.i] - overall[b.i]);
      const out = [];
      seen.clear();
      for (let k = candidates.length - 1; k >= 0 && out.length < limit; k -= 1) {
        const { g, i } = candidates[k];
        const source = sourceOf(i);
        const used = seen.get(source) || 0;
        if (used >= cap) continue;
        seen.set(source, used + 1);
        out.push(itemFor(index, i, whyFor(groups[g], index, i)));
      }
      return out;
    };

    const out = [];
    for (let g = 0; g < groups.length; g += 1) {
      const spec = groups[g];
      const weight = spec.group.facets.reduce((sum, pair) => sum + pair[1], 0);
      const have = spec.group.facets.reduce((sum, pair) => sum + (index.cover[pair[0]] ? pair[1] : 0), 0);
      if (!weight || have / weight < data.min_coverage) continue;
      const candidates = [];
      for (let i = 0; i < n; i += 1) if (groupScore[g][i] > 0) candidates.push({ g, i });
      if (!candidates.length) continue;
      const items = take(candidates);
      if (items.length) out.push({ id: spec.group.id, label: spec.group.label, items });
    }

    if (overallDen) {
      const candidates = [];
      for (let i = 0; i < n; i += 1) if (overall[i] > 0) candidates.push({ g: -1, i });
      if (candidates.length) {
        candidates.sort((a, b) => overall[a.i] - overall[b.i]);
        const items = [];
        seen.clear();
        for (let k = candidates.length - 1; k >= 0 && items.length < limit; k -= 1) {
          const i = candidates[k].i;
          const source = sourceOf(i);
          const used = seen.get(source) || 0;
          if (used >= cap) continue;
          seen.set(source, used + 1);
          items.push(itemFor(index, i, whyAll(index, groups, i)));
        }
        if (items.length) out.push({ id: "best", label: "Closest overall", items });
      }
    }

    const missing = Object.keys(qvals).filter((facet) => !index.cover[facet]);
    // Show the values that actually matched, not the raw paste: chip rows full
    // of "none" or words the vocabulary does not have would be a lie.
    const shown = Object.assign({}, qvals);
    if (typeof tags.caption === "string" && tags.caption.trim()) shown.caption = tags.caption.trim();
    return { query: shown, groups: out, missing, tagged: index.total };
  }

  function whyFor(spec, index, i) {
    const row = index.ids[i];
    const out = [];
    for (const facet of spec.facets) {
      for (const want of facet.wanted) {
        if (row[facet.at].indexOf(want.id) >= 0) out.push(want.value);
      }
    }
    return Array.from(new Set(out));
  }

  function whyAll(index, groups, i) {
    const out = [];
    for (const spec of groups) out.push(...whyFor(spec, index, i));
    return Array.from(new Set(out)).slice(0, 4);
  }

  return { build, rank, parse, normalize, queryValues };
});
