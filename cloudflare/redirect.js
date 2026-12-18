export default {
  fetch(request) {
    const target = new URL(request.url);
    target.protocol = "https:";
    target.host = "frontlinestudiousa.com";
    target.port = "";
    return Response.redirect(target.href, 301);
  },
};
