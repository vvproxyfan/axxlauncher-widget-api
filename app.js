(function () {
  "use strict";

  var codeBlocks = document.querySelectorAll(".code-block");

  codeBlocks.forEach(function (block) {
    var pre = block.querySelector("pre");
    if (!pre) return;

    var button = document.createElement("button");
    button.className = "copy-button";
    button.type = "button";
    button.textContent = "Copy";
    button.setAttribute("aria-label", "Copy code");
    button.setAttribute("aria-live", "polite");

    var setLabel = function (label) {
      button.classList.remove("is-swapping");
      void button.offsetWidth;
      button.textContent = label;
      button.classList.add("is-swapping");
    };

    button.addEventListener("click", function () {
      var text = pre.innerText;
      var done = function () {
        setLabel("Copied");
        window.setTimeout(function () {
          setLabel("Copy");
        }, 1400);
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }

      function fallback() {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand("copy");
          done();
        } catch (error) {
          setLabel("Failed");
        }
        document.body.removeChild(area);
      }
    });

    block.appendChild(button);
  });

  var sections = Array.prototype.slice.call(
    document.querySelectorAll(".doc-section[id], .hero[id]")
  );
  var sideLinks = Array.prototype.slice.call(
    document.querySelectorAll(".side-nav a")
  );

  if (!sections.length || !sideLinks.length || !("IntersectionObserver" in window)) {
    return;
  }

  var visible = new Map();

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          visible.set(entry.target.id, entry.intersectionRatio);
        } else {
          visible.delete(entry.target.id);
        }
      });

      var current = null;
      var best = 0;
      visible.forEach(function (ratio, id) {
        if (ratio >= best) {
          best = ratio;
          current = id;
        }
      });

      if (current) {
        sideLinks.forEach(function (link) {
          link.classList.toggle(
            "active",
            link.getAttribute("href") === "#" + current
          );
        });
      }
    },
    {
      rootMargin: "-96px 0px -55% 0px",
      threshold: [0, 0.15, 0.4, 0.75]
    }
  );

  sections.forEach(function (section) {
    observer.observe(section);
  });
})();
