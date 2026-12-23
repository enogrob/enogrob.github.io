# Experimental ZOAT representation. Interpreted as intent by an LLM.
intention "Create a playable 3D island game for the browser"

source :agency,
  uri: "https://github.com/msitarzewski/agency-agents",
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

assess :understanding, for: :sufficiency
