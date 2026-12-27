// El ojo está entreabierto y en color en todas las webs.
let seen;
check(await until(async () => (seen = await icon()) === "color", 5), `el icono es ${seen} y debía ser color`);
