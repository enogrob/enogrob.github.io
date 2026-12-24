# Experimental ZOAT representation. The host supplies the role definition.
intention "Design the playable island level"

source :agency,
  uri: "https://github.com/msitarzewski/agency-agents",
  ref: "main"

agent :level_designer do
  apply_skill :"level-designer", from: :agency,
    path: "game-development/level-designer.md"

  inquire :game_requirements
  inquire :game_rules, when: :available
  inquire :level_constraints, :navigation
  define :level_plan, from: [:game_requirements, :prior_contributions]
  disclose :missing_inputs, :assumptions
  produce :level_plan
  explain :level_plan, as: :layout_summary
end
