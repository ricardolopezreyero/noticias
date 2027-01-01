// RLR · noticia.capitaltorreon.com (sin la s) lleva a noticias.capitaltorreon.com, a la misma página — Ricardo López Reyero
export default {
  fetch(req) {
    const u = new URL(req.url);
    return Response.redirect('https://noticias.capitaltorreon.com' + u.pathname + u.search, 301);
  }
};
