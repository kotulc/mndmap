const path = require('node:path')

module.exports = function pageContents() {
  return (tree, file) => {
    if (!file.path) return
    const dataPageFile = path.relative(process.cwd(), file.path).split(path.sep).join('/')
    const title = tree.children.find(node => node.type === 'element' && node.tagName === 'h1')
    if (title) {
      title.properties.dataPageFile = dataPageFile
      return
    }
    tree.children.unshift({
      type: 'element',
      tagName: 'mnd-page-contents',
      properties: { dataPageFile },
      children: [],
    })
  }
}
