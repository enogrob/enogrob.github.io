# Experimental ZOAT representation. The host supplies the role definition.
intention "Define the game rules and mechanics"

source :agency,
  uri: "https://github.com/msitarzewski/agency-agents",
  ref: "main"

agent :game_designer do
  apply_skill :"game-designer", from: :agency,
    path: "game-development/game-designer.md"

  inquire :game_requirements
  inquire :player_goals, :core_loop
  define :game_rules, from: :game_requirements
  explain :mechanics, as: :game_rules
end
