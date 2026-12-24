# Experimental ZOAT workflow. The Node.js host implements these stages.
intention "Generate a browser game from the selected specialists' contributions"

# The host invokes selected roles in dependency order only.
execute :selected_roles,
  order: [:game_designer, :level_designer, :technical_artist],
  with: [:game_requirements, :prior_contributions],
  as: :contributions

guardrails do
  preserve :original_intention, :selected_roles
  disclose :missing_inputs, :assumptions, :conflicts
  prohibit :invented_contributions, :unverified_execution_claims
end

agent :web_game_developer do
  inquire :game_requirements, :contributions
  generate :game_code, from: [:game_requirements, :contributions]
end

save :game_code, to: "game.js"
validate :game_code, using: [:syntax_check, :bundle]
explain :execution, as: :execution_report
save :execution_report, to: "explain.md"
