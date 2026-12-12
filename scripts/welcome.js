document.addEventListener('DOMContentLoaded', () => {
  const welcome = document.getElementById('welcome');
  const portuguese = document.documentElement.lang === 'pt-BR';
  const messages = portuguese
    ? [
      'você não é uma boa pessoa. você sabe disso, né?',
      'bem-vindo ao meu site!',
      'dá uma olhada nas minhas redes sociais abaixo!',
      'abra o popup do j7 prime 7 vezes',
      'oi',
      'baixe ferramentas de flash na <a href="/br/tools.html">página de ferramentas</a>!',
      'clique na minha foto de perfil 7 vezes'
    ]
    : [
      "''you're not a good person. you know that, right?''",
      'welcome to my website!',
      'check my socials below!',
      'open the j7 prime popup 7 times',
      'hi',
      'grab flashing tools at the <a href="/tools.html">tools page</a>!',
      'click my pfp 7 times'
    ];
  const message = messages[Math.floor(Math.random() * messages.length)];
  if (prefersReducedMotion() || typeof IntersectionObserver !== 'function') {
    welcome.innerHTML = message;
    return;
  }

  welcome.textContent = '';
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();

    // Animate the text nodes so links keep their markup.
    welcome.innerHTML = message;
    const walker = document.createTreeWalker(welcome, NodeFilter.SHOW_TEXT);
    const parts = [];
    let length = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const content = Array.from(node.data);
      parts.push({ node, content, start: length });
      length += content.length;
      node.data = '';
    }

    const start = performance.now();
    let visible = 0;
    function type(now) {
      const count = Math.min(length, Math.floor((now - start) / 35) + 1);
      if (count > visible) {
        for (const part of parts) {
          const text = part.content.slice(0, Math.max(0, count - part.start)).join('');
          if (part.node.data !== text) part.node.data = text;
        }
        visible = count;
      }
      if (visible < length) requestAnimationFrame(type);
    }
    requestAnimationFrame(type);
  });
  observer.observe(welcome);
}, { once: true });
