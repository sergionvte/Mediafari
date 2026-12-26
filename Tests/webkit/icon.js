// Ojo entreabierto y en color donde la extensión actúa; cerrado y gris en el resto.
const expected = /youtube|x\.com|instagram/.test(location.host) ? "color" : "gris";
let seen;
check(await until(async () => (seen = await icon()) === expected, 5), `el icono es ${seen} y debía ser ${expected}`);
