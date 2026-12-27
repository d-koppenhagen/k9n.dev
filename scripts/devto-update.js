const DevToJS = require('dev-to-js');
const m2j = require('markdown-to-json');

/**
 * The dev.to API_KEY for the user
 */
const API_KEY = 'DEVTO_API_KEY';

/**
 * This URL is used before deploying on dev.to to point to the absolute paths
 */
const BASE_URL = 'https://k9n.dev';

/**
 * This param defines the time between updateing each post
 */
const TIME_BETWEEN_UPDATES = 5000;

/**
 * Flattens `:::tabs` containers (see CONTRIBUTING.md) into plain Markdown for dev.to,
 * which does not know them: every tab becomes a `#### Label` section.
 * Lines inside fenced code blocks are left alone. Unbalanced input is returned unchanged.
 * Self-contained on purpose: the workflow copies only this file.
 * @param {string} markdown
 * @returns {string}
 */
function flattenTabs(markdown) {
  const lines = markdown.split('\n');
  const out = [];
  const stack = [];
  let fence = null;
  for (const line of lines) {
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null;
      out.push(line);
      continue;
    }
    if (fenceMatch && !(fenceMatch[1][0] === '`' && fenceMatch[2].includes('`'))) {
      fence = fenceMatch[1];
      const info = fenceMatch[2];
      const meta = /\btab=(?:"([^"]*)"|'([^']*)')/.exec(info);
      if (stack.at(-1) === 'tabs' && meta) {
        const lang = info.replace(meta[0], '').trim().split(/\s+/)[0] ?? '';
        out.push(`#### ${(meta[1] ?? meta[2]).trim() || lang}`, '', `${fenceMatch[1]}${lang}`);
      } else {
        out.push(line);
      }
      continue;
    }
    if (/^:::tabs(?:[ \t]+toc)?[ \t]*$/.test(line)) {
      stack.push('tabs');
    } else if (/^:::tab(?:[ \t]+(?:"([^"]*)"|'([^']*)'))?[ \t]*$/.test(line)) {
      const m = /^:::tab(?:[ \t]+(?:"([^"]*)"|'([^']*)'))?[ \t]*$/.exec(line);
      stack.push('tab');
      out.push(`#### ${(m[1] ?? m[2] ?? '').trim() || 'Tab'}`, '');
    } else if (/^:::[ \t]*$/.test(line) && stack.length > 0) {
      if (stack.pop() === 'other') out.push(line);
    } else if (/^:::[A-Za-z]/.test(line)) {
      stack.push('other');
      out.push(line);
    } else {
      out.push(line);
    }
  }
  return stack.length === 0 && fence === null ? out.join('\n') : markdown;
}

/**
 * Flattens MDX tab components for dev.to, which does not know them: `<TabGroup>` and
 * `</TabGroup>` lines and `import` lines are dropped, every `<Tab label="X">` becomes a
 * `#### X` section and `</Tab>` is dropped. Lines inside fenced code blocks are left alone.
 * Self-contained on purpose: the workflow copies only this file.
 * @param {string} markdown
 * @returns {string}
 */
function flattenMdxTabs(markdown) {
  const out = [];
  let fence = null;
  for (const line of markdown.split('\n')) {
    if (fence) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null;
      out.push(line);
      continue;
    }
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fenceMatch && !(fenceMatch[1][0] === '`' && fenceMatch[2].includes('`'))) {
      fence = fenceMatch[1];
      out.push(line);
      continue;
    }
    const tab = /^[ \t]*<Tab\s+label=(?:"([^"]*)"|'([^']*)'|\{"([^"]*)"\})\s*>[ \t]*$/.exec(line);
    if (tab) {
      out.push(`#### ${(tab[1] ?? tab[2] ?? tab[3]).trim() || 'Tab'}`, '');
    } else if (
      /^[ \t]*<\/?TabGroup(?:\s[^>]*)?>[ \t]*$/.test(line) ||
      /^[ \t]*<\/Tab>[ \t]*$/.test(line) ||
      /^import\s.+$/.test(line)
    ) {
      continue;
    } else {
      out.push(line);
    }
  }
  return out.join('\n');
}
/**
 * This function hook is executed before posting the data to dev.to for each article
 * @param {Object<any>} articleData The JSON representation of the articles meta data + '.content' for the markdown content
 */
const preUpdateAll = (articleData) => {
  const newData = { ...articleData };
  const source = articleData.content;
  newData.content = flattenTabs(/<TabGroup[\s>]/.test(source) ? flattenMdxTabs(source) : source)
    .replace(/\]\(\//g, `](${BASE_URL}/`) // replace src URLs in MD images
    .replace(/src="\//g, `src="${BASE_URL}/`); // replace <img> tag src URL
  return newData;
};

const articleMap = new Map([
  [
    229947,
    {
      name: '2020-01-angular-scully',
      /**
       * preUpdate: (articleData) => {
       *   return articleData;
       * }
       */
    },
  ],
  [272387, { name: '2020-03-dig-deeper-into-scully-ssg' }],
  [439481, { name: '2020-08-my-development-setup' }],
  [454808, { name: '2020-09-angular-schematics-common-helpers' }],
]);

/**
 * add a delay
 * @param {number} ms the time to wait
 */
function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Runs the sync. Only executed when the file is started as a script (not when required by tests).
 */
function main() {
  /**
   * create the client for the user with the given `apiKey`
   */
  const DevToClient = new DevToJS({ apiKey: API_KEY });

  /**
   * fetch all articles for the user
   */
  DevToClient.getMyArticles().then(async (data) => {
    let errors = false;
    /**
     * iterate through the articles
     * for-of-loop is needed instead of forEach, so run the loop synchronously
     */
    for (const article of data) {
      // find corresponding articles that should be updated
      const localArticleMatch = articleMap.get(article.id);
      if (!localArticleMatch) {
        console.warn(`found article without any match (ID: ${article.id})`);
        return;
      }

      // wait, to be sure to not run into '429: Too many requests' response
      await sleep(TIME_BETWEEN_UPDATES);

      // parse yaml from markdown file and the content into JSON string
      const localArticleDataRaw = m2j.parse(
        [`../blog/${localArticleMatch.name}.md`],
        {
          width: 0,
          content: true,
        },
      );

      // parse JSON string and store the data
      const localArticleData =
        JSON.parse(localArticleDataRaw)[localArticleMatch.name];

      // execute 'preUpdateAll()' function for each post
      let revisedLocalArticleData = preUpdateAll(localArticleData);

      // if 'preUpdate' function for modifying a specific post is defined, run it over the data
      if (localArticleMatch.preUpdate) {
        revisedLocalArticleData = localArticleMatch.preUpdate(
          revisedLocalArticleData,
        );
      }

      // build the POST object
      const options = {
        body_markdown: revisedLocalArticleData.content,
        title: revisedLocalArticleData.title,
        published: Boolean(revisedLocalArticleData.published),
        main_image: `${BASE_URL}/${revisedLocalArticleData.thumbnail.header}`,
        canonical_url: `${BASE_URL}/blog/${localArticleMatch.name}`,
        description: revisedLocalArticleData.description,
        // series?: string,
        // tags?: string[],
        // organization_id?: number
      };

      console.log('⚙️ processing article...');
      console.log(
        JSON.stringify(
          {
            ...options,
            body_markdown: options.body_markdown.substring(0, 20) + '...',
          },
          null,
          2,
        ),
      );

      // finally update the article
      DevToClient.updateArticle(article.id, options).then(
        () => {
          console.log(`✅ Updated article: ${options.title}, id: ${article.id}`);
        },
        (err) => {
          console.error(
            `❌ Error while trying to update article: ${options.title}, id: ${article.id}`,
            err,
          );
          errors = true;
        },
      );
    }

    if (errors) {
      console.error('😓 finished with errors');
      process.exit(1);
    } else {
      console.log('🎉 finished without errors');
    }
  });
}

if (require.main === module) {
  main();
}

module.exports = { flattenTabs, flattenMdxTabs };
