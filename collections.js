const { calendarDate } = require("./config/eleventy/helpers");

function getByDate(collection, globs) {
  let postsByDate = {};
  let posts = collection.getFilteredByGlob(globs);
  posts.forEach(function (post) {
    // Get the year from the date
    let d = calendarDate(post.data.date || post.date, post.inputPath)?.slice(0, 4);
    if (!d) return;
    // Create a new array key with the year
    if (!postsByDate[d]) {
      postsByDate[d] = new Array();
    }
    // Add the post to the year array key
    postsByDate[d].push(post);
  });
  return postsByDate;
}

// Create the new collection
exports.postsByYear = (collection) => {
  return getByDate(collection, ["./src/posts/*.md", "./src/photos/*.md", "./src/bikes/*.md"]);
};

exports.blogPostsByYear = (collection) => {
  return getByDate(collection, ["./src/posts/*.md"]);
};
