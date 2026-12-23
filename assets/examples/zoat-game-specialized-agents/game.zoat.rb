# Experimental ZOAT representation. This file is not executed as Ruby.
intention "Create a playable 3D island game for the browser"

source :agency,
  uri: "https://github.com/msitarzewski/agency-agents",
  ref: "main"

source :game_studio,
  uri: "https://github.com/openai/plugins",
  ref: "main"

agent :game_director do
  inquire :game_requirements

  agents do
    discover :roles, from: :agency, path: "game-development"

    select :roles, by: :game_requirements do
      justify :selected_roles
    end

    activate :selected_roles, when: :relevant
  end
end

agent :web_game_developer do
  apply_skill :"three-webgl-game",
    from: :game_studio,
    path: "plugins/game-studio/skills/three-webgl-game/SKILL.md"
end

assess :understanding, for: :sufficiency
