const find = (id) => {
  const video = document.getElementById(id);
  let answer;
  video.addEventListener("calma-found", ({ detail }) => { answer = JSON.parse(detail).url; }, { once: true });
  video.dispatchEvent(new CustomEvent("calma-find", { bubbles: true }));
  return answer?.replace("https://video.twimg.com/amplify_video/", "") ?? null;
};
const equal = (id, expected) => { const got = find(id); check(got === expected, `${id}: ${got} en vez de ${expected}`); };

equal("a", "111/high.mp4");
equal("b", "222/high.mp4");
equal("c", null); // Un directo no toma el vídeo de otra publicación
equal("d", null); // Ni el de una cita: su portada es de otro vídeo
equal("e", "https://a.fbcdn.net/hd.mp4");
// La web recicla el mismo <video> para otra publicación.
setFiber(a, player(666));
equal("a", "666/high.mp4");
delete a.__reactFiber$x;
equal("a", null);
