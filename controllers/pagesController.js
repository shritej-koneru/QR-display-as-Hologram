const path = require("path");

function sendPage(pageFile) {
  return (_req, res) => {
    res.sendFile(path.join(__dirname, "..", "public", pageFile));
  };
}

const pagesController = {
  viewer: sendPage("viewer.html"),
  gallery: sendPage("gallery.html"),
  marker: sendPage("marker.html"),
  admin: sendPage("admin.html")
};

module.exports = pagesController;