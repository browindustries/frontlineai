// Opens the visitor's mail app. The address is put together on click so it is never printed on a page.
// Without JavaScript the link goes to the contact form in its href.
document.querySelectorAll('[data-mail]').forEach(function (link) {
  link.addEventListener('click', function (event) {
    event.preventDefault();
    var query = [];
    if (link.dataset.mail) query.push('subject=' + encodeURIComponent(link.dataset.mail));
    if (link.dataset.body) query.push('body=' + encodeURIComponent(link.dataset.body.split('|').join('\n')));
    location.href = 'mail' + 'to:' + ['info', ['onvergehq', 'com'].join('.')].join(String.fromCharCode(64)) + (query.length ? '?' + query.join('&') : '');
  });
});
