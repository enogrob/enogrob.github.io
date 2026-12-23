# ZOAT Game Agents workflow

## Files

- director.zoat.rb describes the intention and specialist selection.
- generation.zoat.rb describes contributions, code generation, saving and checks.
- specialists/game_designer.zoat.rb describes game rules and mechanics.
- specialists/level_designer.zoat.rb describes the level layout.
- specialists/technical_artist.zoat.rb describes visual direction.
- specialists/web_developer.zoat.rb describes the developer's code generation.
- runner.mjs implements this particular workflow in the host. It selects from the three roles with local ZOAT scripts, loads each role definition and its matching script, and passes named contributions to later selected specialists and the developer.
- zoat-lang-iop.md is a snapshot of the public skill identified in skill-source.json.
- translation-prompt.md and ../translate-zoat.mjs support a separate, model-assisted prompt-to-ZOAT translation.
- ../run-workflow.mjs runs the workflow.
- tests/ contains offline tests.

The Ruby-shaped files are semantic guidance passed to the model. The host implements a fixed workflow; it does not evaluate Ruby or interpret arbitrary ZOAT programs. Workflow-specific verbs such as execute and generate are candidate notation. Changing them alone does not change host behavior.

## Specialist handoffs

The director chooses one to three roles. The host orders only the selected roles by dependency: Game Designer (game_rules), Level Designer (level_plan), Technical Artist (visual_plan). Each receives the original intention and a snapshot of preceding contributions. A skipped role is not silently activated: its missing output is declared in missingInputs. The developer receives all collected contributions and any missing kinds. The runner records execution_order and handoff events, with producer role, kind and output SHA-256; contributions.json retains the text. This is host-mediated collaboration, not peer-to-peer messaging or proof that a model followed every instruction.

## Run offline

From the project root, using Node.js 24 and installed project dependencies:

    npm ci
    node orchestration/run-workflow.mjs --mock
    node --test orchestration/workflow/tests/*.test.mjs

Mock mode uses fixed specialist responses and the existing proposal as a game fixture. It exercises the host and checks, not model generation. The requested intention does not change that fixture.

## Run with a model

Set OPENAI_API_KEY and OPENAI_MODEL in the environment, then:

    node orchestration/run-workflow.mjs --execute

Optional intent:

    node orchestration/run-workflow.mjs --execute --intent "Create a playable 3D island game for the browser"

The API receives the intention, ZOAT guidance, catalog or selected role references, specialist contributions, existing game source and HTML as relevant. Calls may incur charges. Uncached role definitions are fetched from the public Agency Agents repository. Keep credentials out of files and logs.

Each run creates orchestration/runs/<run-id>/ with contributions.json, game.js, trace.json and explain.md when those stages succeed. Failed runs retain a trace and explanation. The existing src/game.js and published game are not replaced.

## Translate a prompt using the skill

Edit translation-prompt.md, configure the same environment variables, and run:

    node orchestration/translate-zoat.mjs --execute

This requests two new ZOAT proposals using the pinned skill snapshot and saves them under orchestration/runs/translation-<id>/. Review the proposals before replacing the working files. The translation report explicitly records that semantic review and Ruby syntax checking are pending.

## Verification boundaries

The runner checks JavaScript syntax and bundles with esbuild without executing generated code. It restricts direct imports from the generated entry to Three.js. These checks do not establish gameplay correctness or browser compatibility. Browser playtesting remains necessary. Ruby syntax can be checked separately with ruby -c when Ruby is available; Ruby is not required by the host workflow.
