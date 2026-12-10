"use strict";

window.MonkeyClimb = (() => {
  function create({panel, monkey, rungs, steps, pose, effect, sparks, reducedMotion}) {
    let height = 0;
    let goal = 0;
    let animation;
    let sequence = 0;

    function render() {
      monkey.style.setProperty("--rise", (goal ? height / goal * 53 : 0) + "%");
      steps.textContent = goal ? height + " / " + goal : "";
      panel.setAttribute("aria-label", goal ? "Макака · " + height + " из " + goal + " ступеней" : "Макака у пальмы");
      for (const [index, rung] of Array.from(rungs.children).entries()) {
        rung.classList.toggle("lit", index <= height);
      }
    }

    function reset(state) {
      sequence++;
      animation?.cancel();
      height = state?.height ?? 0;
      goal = state?.goal ?? 0;
      rungs.replaceChildren(...Array.from({length: goal ? goal + 1 : 0}, () => document.createElement("i")));
      sparks.replaceChildren();
      pose("idle");
      render();
    }

    async function move(next, reaction, summit) {
      const current = ++sequence;
      animation?.cancel();
      sparks.replaceChildren();
      const up = summit || next > height;
      const offset = panel.clientHeight * .53 * (next - height) / goal;
      height = next;
      pose(reaction);
      render();
      const lift = Math.min(summit ? 55 : 36, monkey.clientWidth * (summit ? .34 : .22));
      const frames = up ? [
        {transform: `translate(0,${offset}px)`},
        {offset:.14, transform: `translate(0,${offset}px) scale(1.09,.92)`, easing:"ease-out"},
        {offset:.57, transform: `translate(${summit ? 18 : 10}px,${-lift}px) rotate(${summit ? 16 : 9}deg)`, easing:"ease-in"},
        {offset:.87, transform:"translate(0,0) scale(1.08,.93)", easing:"ease-out"},
        {transform:"none"}
      ] : [
        {transform: `translate(0,${offset}px)`, easing:"ease-in"},
        {offset:.75, transform:"translateX(-7px) rotate(10deg)"},
        {transform:"none"}
      ];
      const sound = effect(up ? summit ? "summit" : "jump" : "slide");
      if (!reducedMotion.matches) {
        animation = monkey.firstElementChild.animate(frames, up ? summit ? 580 : 500 : 380);
        await animation.finished.catch(() => {});
      }
      if (current !== sequence) return;
      if (up) {
        sparks.style.bottom = `calc(15% + ${height / goal * 53}%)`;
        for (const [x, y] of [[-25,-18],[-13,-31],[9,-29],[25,-16],[18,10]]) {
          const star = document.createElement("i");
          star.textContent = "✦";
          star.style.setProperty("--dx", x + "px");
          star.style.setProperty("--dy", y + "px");
          sparks.append(star);
        }
        await sound;
        if (current === sequence) await effect("land");
      } else {
        await sound;
      }
    }

    return {reset, move};
  }

  return {create};
})();
