"use strict";

window.MonkeyVictory = (() => {
  const minimumDuration = 2750;
  const rewards = Array.from({length:15}, (_, index) => {
    const image = new Image();
    const number = String(index + 1).padStart(2, "0");
    image.src = "assets/monkey_win_" + number + (index === 0 ? ".webp" : ".jpg");
    void image.decode().catch(() => {});
    return image;
  });
  let remaining = [];
  let previous;

  function nextReward() {
    if (!remaining.length) {
      remaining = [...rewards];
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
      }
      if (remaining.length > 1 && remaining.at(-1) === previous) {
        const last = remaining.length - 1;
        const index = Math.floor(Math.random() * last);
        [remaining[index], remaining[last]] = [remaining[last], remaining[index]];
      }
    }
    previous = remaining.pop();
    return previous.src;
  }

  function create() {
    const dialog = document.createElement("dialog");
    dialog.className = "monkey-victory";
    dialog.setAttribute("aria-labelledby","monkey-victory-title");
    const content = document.createElement("div");
    content.className = "monkey-victory-content";
    const image = new Image();
    image.alt = "Победная иллюстрация с обезьянкой";
    image.className = "monkey-victory-image";
    const title = document.createElement("h2");
    title.id = "monkey-victory-title";
    const particles = document.createElement("div");
    particles.className = "monkey-victory-particles";
    particles.setAttribute("aria-hidden","true");
    const colors = ["#ffdd55","#fff3b1","#82dbb5","#cea9ff","#ff8d97"];
    for(let i=0;i<38;i++){
      const piece = document.createElement("span");
      const angle = i * 2.399963;
      const radius = 30 + (i % 8) * 4;
      piece.textContent = i % 4 === 0 ? "★" : i % 4 === 1 ? "✦" : "";
      if(!piece.textContent) piece.classList.add("confetti");
      piece.style.setProperty("--x", Math.cos(angle) * radius + "vw");
      piece.style.setProperty("--y", Math.sin(angle) * radius * .62 + "vh");
      piece.style.setProperty("--rotation", (i * 41 - 180) + "deg");
      piece.style.setProperty("--delay", (i % 7) * 49 + "ms");
      piece.style.setProperty("--particle",colors[i % colors.length]);
      particles.append(piece);
    }
    content.append(image,title);
    dialog.append(content,particles);
    dialog.addEventListener("cancel",event=>event.preventDefault());
    document.body.append(dialog);

    let active;
    function close(){
      if(active){
        clearTimeout(active.timer);
        active.release();
        active = null;
      }
      if(dialog.open)dialog.close();
    }

    async function show({golden, last, audio}){
      if(active)return false;
      const scene = {};
      active = scene;
      image.src = nextReward();
      dialog.classList.toggle("golden",golden);
      title.textContent = golden ? "Золотой банан!" : last ? "Ура! Бананы!" : "Бананы!";
      dialog.showModal();
      const visual = new Promise(resolve=>{
        scene.release = resolve;
        scene.timer = setTimeout(resolve, minimumDuration);
      });
      await Promise.all([visual,audio()]);
      if(active !== scene)return false;
      close();
      return true;
    }

    return {show,close};
  }

  return {create};
})();
