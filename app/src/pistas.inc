// Hecho a partir de ia/juegos.js
static const std::pair<const char*, const char*> PISTAS_TIPO[] = {
  {"carrera", R"(\b(carreras?|pista|carros?|autos?|coches?|racing|formula|motos?|kart|manejar|conducir)\b)"},
  {"nave", R"(\b(naves?|galax|asteroid|aviones|volar|vuele|vuela|marcianit|espacial de disparos))"},
  {"arena", R"(\b(oleadas?|arena|batalla|guerra|pelea|pelear|luchar?|sobrevivi|supervivencia|zombis?|shooter|dispar|matar?))"},
  {"corredor", R"(\b(corredor|runner|infinit|esquiv|sin parar|carril|escap|huir|huye|fuga))"},
  {"plataformas", R"(\b(plataformas?|salt|parkour|obby|escalar|trepar|niveles))"},
  {"corredor", R"(\b(correr|corra|corre)\b)"},
  {"explorar", R"(\b(aventura|explor|recog|recolect|juntar?|busca|tesoros?|mundo abierto|encontrar|laberinto))"}};
static const std::pair<const char*, const char*> PISTAS_MUNDO[] = {
  {"nieve", R"(\b(nieve|hielo|invierno|navidad|artic|polo|congelad))"},
  {"desierto", R"(\b(desierto|arena del|egipt|piramide|oeste|vaquer))"},
  {"espacio", R"(\b(espacio|galax|espacial|planeta|luna|marte|estrellas|astronaut|cosmos))"},
  {"oceano", R"(\b(mar|oceano|submarin|playa|acuatic|agua|isla|pirata)\b)"},
  {"volcan", R"(\b(volcan|lava|fuego|infierno))"},
  {"dulces", R"(\b(dulces?|caramel|chocolate|golosina|pastel|helado))"},
  {"ciudad", R"(\b(ciudad|urban|calle|edificio|barrio|trafico))"},
  {"noche", R"(\b(noche|oscur|terror|miedo|cementerio|halloween|fantasma|vampir))"},
  {"castillo", R"(\b(castillo|reino|medieval|caballero|princesa|rey|reina|mago))"},
  {"bosque", R"(\b(bosque|selva|jungla|campo|pradera|jardin|granja))"}};
static const std::pair<const char*, const char*> FAMOSOS[] = {
  {"plataformas", R"(\b(mario|sonic|crash|megaman|donkey|rayman|celeste|hollow)\b)"},
  {"corredor", R"(\b(subway|temple run|geometry|flappy)\b)"},
  {"arena", R"(\b(fortnite|free fire|call of duty|doom|brawl|vampire surv|pubg|halo)\b)"},
  {"nave", R"(\b(galaga|space invaders|star fox)\b)"},
  {"carrera", R"(\b(mario kart|need for speed|forza|gran turismo|asphalt)\b)"},
  {"explorar", R"(\b(minecraft|zelda|pokemon|pok[eé]mon|roblox|pac-?man|among us|gta|genshin)\b)"}};
