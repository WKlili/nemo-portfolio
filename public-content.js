// Shared, lightweight document metadata. Markdown bodies are never bundled in
// the homepage JavaScript; only a file explicitly being read is fetched.
import { HOME } from './identity.js';
export { HOME } from './identity.js';
export const routeForHome = language => language === 'en' ? 'en/' : '';
export const routeForDirectory = (section, language) => routeForHome(language) + section + '/';

export function mergeDocumentIndex(baseTree, documents, language, loaded = new Map()) {
  const tree = {...baseTree};
  for (const section of ['posts','misc']) {
    if (documents.some(doc => doc.section === section)) {
      const description = language === 'en'
        ? section === 'posts' ? 'Technical thoughts and practice.' : 'A place for notes, interests and experiments.'
        : section === 'posts' ? '这里记录技术思考与实践。' : '这里收集随手记录、兴趣与实验。';
      tree[HOME + '/' + section] = {...tree[HOME + '/' + section], description};
    }
  }
  for (const doc of documents) {
    if (!doc.virtualPath.startsWith(HOME + '/' + doc.section + '/')) continue;
    const path = doc.virtualPath;
    tree[path] = {
      type:'file', content:loaded.get(doc.id) ?? '', docId:doc.id, title:doc.title,
      route:doc.route, rawPath:doc.rawPath, byteLength:doc.byteLength
    };
    let dir = path.slice(0,path.lastIndexOf('/'));
    while (dir !== HOME && !tree[dir]) {
      tree[dir] = {type:'dir'};
      dir = dir.slice(0,dir.lastIndexOf('/'));
    }
  }
  return tree;
}
