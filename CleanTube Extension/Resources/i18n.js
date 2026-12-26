// Español si Safari está en español; inglés en los demás idiomas.
const inSpanish = navigator.language.startsWith("es");
const say = (spanish, english) => (inSpanish ? spanish : english);
