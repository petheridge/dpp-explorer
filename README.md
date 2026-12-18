# DPP Explorer

**An offline, single-file viewer for EU Digital Product Passport semantic packages.**

The DPP Registry publishes each passport's data model as a zip of JSON Schemas, SHACL shapes, SKOS vocabularies and JSON-LD contexts. Those files are precise but hard to read unless you work with RDF every day. DPP Explorer turns them into something a compliance engineer, product owner or supplier can browse: every field in plain English, how to write it in JSON, the rules it must pass and the error message you get when it doesn't.

It is one HTML file. There is nothing to install and no server, and it works offline in any modern browser. Your files never leave your computer.

![Data dictionary showing the Battery weight field and its rules](docs/screenshots/dictionary.png)

## Getting started

You need the **DPP Registry – Semantic Data Artifacts** zip. Download it from the European Commission's [Digital Product Passport resources and documentation page](https://single-market-economy.ec.europa.eu/single-market/digital-product-passport/resources-documentation_en), which also has the *Semantic Data Guide* that explains it. Check there for newer releases.

**Use it online:** open **[petheridge.github.io/dpp-explorer](https://petheridge.github.io/dpp-explorer/)** and drop the DPP Registry's semantic data artefacts zip onto the page. The page is static: the zip is read by your browser and is not uploaded anywhere.

**Or keep a copy to use offline:**

1. Download **[dpp-explorer.html](https://github.com/petheridge/dpp-explorer/releases/latest/download/dpp-explorer.html)** from the [latest release](https://github.com/petheridge/dpp-explorer/releases/latest). Earlier versions are on the [releases page](https://github.com/petheridge/dpp-explorer/releases).
2. Open it in Chrome, Edge, Firefox or Safari.
3. Drop the zip onto the page, or click **Choose zip file**.

To give colleagues a ready-to-use copy, open the **⋯** menu and choose **Save viewer with this package**. You get a single HTML file with that zip built in, which opens straight to the data.

When a new release of the package comes out, drop the new zip in. Every page rebuilds from it; nothing about the battery passport is hard-coded.

## What you can do

| | |
|---|---|
| **Overview** | How the passport is built: the Core, product-group and sub-group layers with their release numbers, who can see which fields (public and restricted views), and the rules every passport must pass. |
| **Data dictionary** | Every field, with its definition, legal basis, access level, format, allowed values and units, the JSON Schema and SHACL rules, the possible error messages, an example from the official test files and a JSON template. Shows where the schema and the regulation text disagree. Exports to CSV for Excel. |
| **Battery type switch** | Pick EVB, IND or LMT (or All) once in the top bar; every page follows it. |
| **Code lists** | Each controlled vocabulary with its labels and the exact value to put in the JSON. |
| **Error messages** | The full error catalogue, linked to the fields that raise each code. |
| **Templates** | The official example passports with every field name clickable, plus a template builder for any battery type and access view. |
| **Check a passport** | Paste or drop a passport JSON and get the official error codes back, grouped by field, with a fix hint and a jump to the offending line. |
| **Compare versions** | Load two package zips to see what changed: fields added or removed, new mandatory requirements, changed rules, reworded error messages, new code values. |
| **Package files** | Every file in the zip with syntax colouring and line numbers. |
| **Search** | <kbd>Ctrl</kbd> + <kbd>K</kbd> searches fields, codes, error messages and files at once. |

Light and dark themes follow your system setting and can be switched in the top bar.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/overview.png" alt="Overview page"><br><sub>Overview: layers, access views and passport-wide rules</sub></td>
<td width="50%"><img src="docs/screenshots/checker.png" alt="Passport checker with errors"><br><sub>Checker: official error codes, fix hints and line numbers</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/dark.png" alt="Dark theme, comparing battery types"><br><sub>Dark theme, comparing requirements across battery types</sub></td>
<td width="50%"><img src="docs/screenshots/files.png" alt="Package file viewer"><br><sub>Raw package files with syntax colouring</sub></td>
</tr>
</table>

## How it reads a package

DPP Explorer works out the structure from the files themselves:

| Package part | What DPP Explorer takes from it |
|---|---|
| `vocabs/*.ttl` (SKOS) | Field names and definitions, legal basis, access level and per-sub-group obligations (from `skos:scopeNote`), code lists and the error-message catalogue |
| `shapes/*.ttl` (SHACL) | Cardinality, data types, fixed units and values, code-list checks and the error code for each rule |
| `schemas/*.json` (JSON Schema) | JSON field names, nesting, formats and value rules, mandatory and "one of" groups, and the error code for each rule (`errorMessage`) |
| `contexts/*.jsonld` | The semantic identifier behind each JSON field |
| `tests/**/*.json` | Example passports, shown alongside each field |

Folder paths of the form `core/<version>/…`, `products/<group>/<version>/…` and `products/<group>/subgroups/<code>/<version>/…` give the layers and their releases. Packages from before release 2.0.0, which use `product/…/subgroup/…`, still load.

## About the checker

The checker validates against the package's JSON Schemas, then applies the SHACL rules that JSON Schema can't express: fixed units and values (for example, battery weight in kilograms or grams, granularity `item`), membership of the code lists, exactly one release identifier per layer, and no fields outside the data model. It detects the battery type and access views from the passport's `contentSpecificationIds` and fields, or you can set them yourself.

It is a reading aid, not the registry's validator. A passport that passes here may still be rejected, and passing does not show legal compliance.

## Privacy

Everything runs in your browser. The code makes no network requests: no analytics, no fonts or scripts from other sites, no uploads. The only thing stored is your theme choice, in your browser's local storage.

## Building from source

The page is assembled from the files in [`src/`](src); the zip and RDF parsing comes from [n3](https://github.com/rdfjs/N3.js) and [fflate](https://github.com/101arrowz/fflate), bundled with esbuild.

```sh
npm install
python3 tools/build.py                        # dist/dpp-explorer.html (opens empty)
python3 tools/build.py --embed package.zip    # dist/dpp-explorer-package.html (zip built in)
```

| File | Purpose |
|---|---|
| `src/engine.js` | Reads the zip: layers, views, fields, vocabularies, SHACL rules, contexts and examples |
| `src/validator.js` | JSON Schema checker plus the SHACL-derived checks |
| `src/app.js` | User interface |
| `src/styles.css` | Light and dark themes |
| `src/shell.html` | Page template the build fills in |
| `tools/build.py` | Bundles everything, gathers the open-source licence notices and writes `dist/` |

## Disclaimer

DPP Explorer is an independent, unofficial tool. It is not affiliated with, endorsed by, or produced on behalf of the European Commission or the Digital Product Passport Registry. The published semantic package and the applicable EU legislation are the only authoritative sources. Nothing in this tool is legal advice. It is provided "as is", without warranty of any kind.

This repository does not include the Commission's package; download it from the [Commission's DPP resources and documentation page](https://single-market-economy.ec.europa.eu/single-market/digital-product-passport/resources-documentation_en).

## Licence

[MIT](LICENSE). The bundled open-source components keep their own licences (MIT and BSD-3-Clause); their notices are in [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt) and inside the app under **About**.
