# Experimental ZOAT representation. The host requests and saves the code.
intention "Generate the browser game from specialist contributions"

source :game_studio,
  uri: "https://github.com/openai/plugins",
  ref: "main"

agent :web_game_developer do
  apply_skill :"three-webgl-game", from: :game_studio,
    path: "plugins/game-studio/skills/three-webgl-game/SKILL.md"

  inquire :game_requirements
  inquire :game_rules, :level_plan, :visual_plan, when: :available
  generate :game_code, from: [:game_requirements, :contributions]
  disclose :missing_inputs, :assumptions, :conflicts
  explain :implementation, as: :code_summary
end
