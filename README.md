# ARC-DesignX — Web prototype
Single-screen, zero dependency, local-first web app. Serve dist/ with a static HTTP server. No backend or paid services needed. All geometry is stored in feet with display conversion.
- engine.mjs: deterministic rectangular central corridor partition search, minimum clear dimensions, boundary and overlap checks, direct corridor access, heuristic fit score.
- app.mjs: SVG workspace, exact numeric geometry edits, undo/redo, local save, portable JSON project export/import, SVG, basic DXF line geometry, print/PDF, conceptual furniture and isometric views.
- tests/engine.test.mjs: node tests/engine.test.mjs.
Road orientation rotates the planning axis (width is frontage and length is depth). Wall thickness is modeled by clearance insets, not a full wall topology. This is not a code compliance check or construction documentation.
Future: reuse engine interface in a React/Tauri shell, replace rectangular solver with polygon geometry and OR-Tools, add multi-floor constraints, parametric wall topology, real 3D and furniture, licensed DWG, optional AI service and encrypted SQLite project storage. 

## v0.2
- Compact-footprint search avoids forcing room sizes to fill the entire buildable envelope. The solver samples width/partition options, preserves mandatory clear dimensions and preferred room areas where feasible, and leaves unused plot space open.
- Detailed heuristic geometry metrics: area fit, aspect ratio, bedroom rear-position, non-corridor share; plot coverage and open-area calculations.
- Transactional shared partition resizing and room swapping, with validation and undo/redo.
- Pan navigation, schematic exterior windows and furniture symbols; concept entry opening.
- Invalid new requirements preserve existing proposals. Imported plans are validated before loading.
- Still a single-storey rectangular planning prototype; furniture/window symbols are schematic, not detailed architectural specifications or clearance certification. No cloud AI or construction-code certification.
