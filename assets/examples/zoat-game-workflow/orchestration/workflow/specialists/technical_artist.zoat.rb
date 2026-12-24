# Experimental ZOAT representation. The host supplies the role definition.
intention "Define the visual direction for the browser game"

source :agency,
  uri: "https://github.com/msitarzewski/agency-agents",
  ref: "main"

agent :technical_artist do
  apply_skill :"technical-artist", from: :agency,
    path: "game-development/technical-artist.md"

  inquire :game_requirements
  inquire :game_rules, :level_plan, when: :available
  inquire :visual_constraints, :browser_performance
  define :visual_plan, from: [:game_requirements, :prior_contributions]
  disclose :missing_inputs, :assumptions
  produce :visual_plan
  explain :visual_plan, as: :visual_summary
end
