// Docusaurus 2 exposed these indexes even before the first tag or blog post.
module.exports = function emptyIndexes({baseUrl}) {
  return {
    name: 'empty-indexes',
    allContentLoaded({allContent, actions}) {
      const {loadedVersions} = allContent['docusaurus-plugin-content-docs'].default;
      for (const version of loadedVersions) {
        if (version.isLast && !version.docs.some(doc => !doc.unlisted && doc.tags.length > 0)) {
          actions.addRoute({
            path: version.tagsPath,
            exact: true,
            component: require.resolve('./Tags'),
          });
        }
      }

      const blog = allContent['docusaurus-plugin-content-blog']?.default;
      if (!blog?.blogPosts.some(post => !post.metadata.unlisted)) {
        actions.addRoute({
          path: baseUrl + 'blog/archive',
          exact: true,
          component: '@theme/BlogArchivePage',
          props: {archive: {blogPosts: []}},
        });
      }
    },
  };
};
