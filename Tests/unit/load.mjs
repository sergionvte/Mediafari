// Carga los archivos de la extensión como lo hace Safari: scripts clásicos que comparten un mismo ámbito.
import { readFileSync } from "node:fs";
import vm from "node:vm";

const resources = new URL("../../CleanTube Extension/Resources/", import.meta.url);

export function load(files, names, globals = {}) {
  const context = vm.createContext({ navigator: { language: "es" }, URL, ...globals });
  const code = files.map((file) => readFileSync(new URL(file, resources), "utf8")).join("\n");
  return vm.runInContext(`${code}\n;({ ${names.join(", ")} })`, context);
}

// Lo que sale del otro ámbito tiene otros prototipos: se compara por contenido.
export const plain = (value) => JSON.parse(JSON.stringify(value));

export function fakeStore(data) {
  return {
    data,
    async get(defaults) {
      await null;
      return structuredClone(Object.fromEntries(Object.entries(plain(defaults)).map(([key, value]) => [key, data[key] ?? value])));
    },
    async set(change) {
      await null;
      Object.assign(data, plain(change));
    },
  };
}
