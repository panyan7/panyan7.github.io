// Blog System - Markdown parser and blog list generator
class BlogSystem {
    constructor() {
        this.blogs = [];
        this.originalContent = null;
        this.init();
    }

    async init() {
        // Store the original content (legacy list markup, if present)
        const pageContent = document.querySelector('.page.active');
        if (pageContent) {
            this.originalContent = pageContent.innerHTML;
        }
        
        await this.loadBlogs();
        this.handleNavigation();
        document.addEventListener('site-language-change', () => {
            const post = this.blogs.find(blog => blog.filename === window.location.hash.slice(1));
            if (post) this.updatePostLabels(post);
            else if (this.usesHexBoard()) window.HexBoard.render(true);
            else this.renderBlogList();
        });
    }

    usesHexBoard() {
        return typeof window.HexBoard !== 'undefined' && document.getElementById('hex-board');
    }

    async loadBlogs() {
        try {
            // Try to get the list of blog files from the JSON file
            const response = await fetch('../writings/blog-list.json');
            
            if (response.ok) {
                const data = await response.json();
                const blogFiles = data.files;

                console.log('Found blog files:', blogFiles);
                
                // Load each blog file (markdown files)
                for (const file of blogFiles) {
                    try {
                        const blogResponse = await fetch(`../posts/${file}`);
                        if (blogResponse.ok) {
                            const markdown = await blogResponse.text();
                            const blog = this.parseMarkdown(markdown, file);
                            this.blogs.push(blog);
                        }
                    } catch (error) {
                        console.error(`Error loading blog ${file}:`, error);
                    }
                }
            } else {
                // Fallback: try to load known files if JSON file is not available
                await this.loadFallbackBlogs();
            }
        } catch (error) {
            console.error('Error fetching blog list, using fallback:', error);
            await this.loadFallbackBlogs();
        }

        // Sort blogs by date (newest first)
        this.blogs.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    handleNavigation() {
        // Check if we're viewing a specific blog post
        const hash = window.location.hash.substring(1); // Remove the #
        
        if (hash) {
            // Load the specific blog post
            this.loadBlog(hash);
        } else {
            // Show the blog list
            this.renderBlogList();
        }
        
        // Listen for hash changes
        window.addEventListener('hashchange', () => {
            const newHash = window.location.hash.substring(1);
            if (newHash) {
                this.loadBlog(newHash);
            } else {
                this.showBlogList();
            }
        });
    }

    async loadFallbackBlogs() {
        // Fallback method when JSON file is not available
        const fallbackFiles = [];

        for (const file of fallbackFiles) {
            try {
                const response = await fetch(`../posts/${file}`);
                if (response.ok) {
                    const markdown = await response.text();
                    const blog = this.parseMarkdown(markdown, file);
                    this.blogs.push(blog);
                }
            } catch (error) {
                console.error(`Error loading fallback blog ${file}:`, error);
            }
        }
    }


    parseMarkdown(markdown, filename) {
        // Parse frontmatter
        const frontmatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
        const match = markdown.match(frontmatterRegex);
        
        if (!match) {
            throw new Error(`Invalid markdown format in ${filename}`);
        }

        const frontmatter = match[1];
        const content = match[2];

        // Parse frontmatter fields
        const title = this.extractFrontmatterField(frontmatter, 'title');
        const titleEn = this.extractFrontmatterField(frontmatter, 'title_en');
        const titleZh = this.extractFrontmatterField(frontmatter, 'title_zh');
        const date = this.extractFrontmatterField(frontmatter, 'date');
        const language = this.extractFrontmatterField(frontmatter, 'language') || 'en';
        const background = this.extractFrontmatterFieldMultiLine(frontmatter, 'background');

        return {
            filename: filename.replace('.md', ''),
            title,
            titleEn: titleEn || title,
            titleZh: titleZh || title,
            date,
            language,
            background,
            backgroundZh: this.extractFrontmatterFieldMultiLine(frontmatter, 'background_zh'),
            content: this.parseMarkdownContent(content)
        };
    }

    extractFrontmatterField(frontmatter, field) {
        const regex = new RegExp(`^${field}:\\s*["']?(.*?)["']?$`, 'm');
        const match = frontmatter.match(regex);
        return match ? match[1].trim() : '';
    }

    extractFrontmatterFieldMultiLine(frontmatter, field) {
        // Try to match single line first
        const singleLineRegex = new RegExp(`^${field}:\\s*["']?([^"'\n]*)["']?$`, 'm');
        const singleMatch = frontmatter.match(singleLineRegex);
        if (singleMatch) return singleMatch[1].trim();
        
        // Try to match multiline with quotes
        const multiLineRegex = new RegExp(`^${field}:\\s*["']([\\s\\S]*?)["']$`, 'm');
        const multiMatch = frontmatter.match(multiLineRegex);
        if (multiMatch) return multiMatch[1].trim();
        
        // Try to match multiline without quotes (until next field or end)
        const noQuotesRegex = new RegExp(`^${field}:\\s*([\\s\\S]*?)(?=\\n[A-Za-z_][A-Za-z0-9_]*:|$)`, 'm');
        const noQuotesMatch = frontmatter.match(noQuotesRegex);
        return noQuotesMatch ? noQuotesMatch[1].trim() : '';
    }

    parseMarkdownContent(content) {
        // Use marked library for better markdown conversion
        if (typeof marked !== 'undefined') {
            const { text, codeBlocks } = this.extractFencedCodeBlocks(content);
            const { text: afterDisplay, displayMath } = this.extractDisplayMath(text);
            const { text: afterInline, inlineMath } = this.extractInlineMath(afterDisplay);

            let html = marked.parse(afterInline);
            html = this.restoreFencedCodeBlocks(html, codeBlocks);
            html = this.renderKatexInHtml(html, displayMath, inlineMath);
            return html;
        } else {
            console.log('Using fallback markdown to HTML converter');
            // Fallback simple markdown to HTML converter
            let html = content;
            
            // Headers
            html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
            html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
            html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
            
            // Paragraphs
            html = html.replace(/^(?!<[h1-6])(.+)$/gim, '<p>$1</p>');
            
            // Clean up multiple paragraph tags
            html = html.replace(/<\/p>\s*<p>/g, '\n\n');
            
            return html;
        }
    }

    extractFencedCodeBlocks(content) {
        const codeBlocks = [];
        const text = content.replace(/```[\s\S]*?```/g, (match) => {
            const i = codeBlocks.length;
            codeBlocks.push(match);
            return `\n\nCODEBLOCK${i}\n\n`;
        });
        return { text, codeBlocks };
    }

    restoreFencedCodeBlocks(html, codeBlocks) {
        return html.replace(/CODEBLOCK(\d+)/g, (_, i) => {
            const raw = codeBlocks[Number(i)] || '';
            const m = raw.match(/^```[^\r\n]*\r?\n([\s\S]*?)\r?\n```$/);
            const inner = m ? m[1] : raw.replace(/^```[^\r\n]*\r?\n?/, '').replace(/\r?\n```$/, '');
            return `<pre><code>${this.escapeHtml(inner)}</code></pre>`;
        });
    }

    extractDisplayMath(content) {
        const displayMath = [];
        const text = content.replace(/\$\$([\s\S]*?)\$\$/g, (match, body) => {
            const i = displayMath.length;
            displayMath.push(body);
            return `\n\nMATHDISPLAY${i}\n\n`;
        });
        return { text, displayMath };
    }

    extractInlineMath(content) {
        const inlineMath = [];
        const text = content.replace(/\$([^$\n]+)\$/g, (match, body) => {
            const i = inlineMath.length;
            inlineMath.push(body);
            return `MATHINLINE${i}`;
        });
        return { text, inlineMath };
    }

    renderKatexInHtml(html, displayMath, inlineMath) {
        if (typeof katex === 'undefined') {
            console.warn('KaTeX not loaded; math will appear as plain text');
            html = html.replace(/MATHDISPLAY(\d+)/g, (_, i) => {
                const tex = (displayMath[Number(i)] || '').trim();
                return `<pre class="math-fallback">${this.escapeHtml(tex)}</pre>`;
            });
            html = html.replace(/MATHINLINE(\d+)/g, (_, i) => {
                const tex = (inlineMath[Number(i)] || '').trim();
                return `<code class="math-fallback">${this.escapeHtml(tex)}</code>`;
            });
            return html;
        }

        const katexOpts = { throwOnError: false, strict: 'ignore' };

        html = html.replace(/MATHDISPLAY(\d+)/g, (_, i) => {
            const tex = (displayMath[Number(i)] || '').trim();
            return katex.renderToString(tex, { ...katexOpts, displayMode: true });
        });
        html = html.replace(/MATHINLINE(\d+)/g, (_, i) => {
            const tex = (inlineMath[Number(i)] || '').trim();
            return katex.renderToString(tex, { ...katexOpts, displayMode: false });
        });
        return html;
    }

    escapeHtml(text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    renderBlogList() {
        SiteLanguage.updatePageTitle();
        if (this.usesHexBoard()) {
            window.HexBoard.showList(this.blogs);
            return;
        }

        const blogListContainer = document.getElementById('blog-list');
        if (!blogListContainer) return;

        let html = '';
        this.blogs.forEach(blog => {
            const title = SiteLanguage.text(blog.titleEn, blog.titleZh);
            html += `
                <div class="blog-item">
                    <div class="blog-title-row">
                        <span class="blog-date-condensed">${this.formatDateCondensed(blog.date)}</span>
                        <div class="blog-title-container">
                            <h3 class="blog-title"><a href="#${this.escapeHtml(blog.filename)}">${this.escapeHtml(title)}</a></h3>
                        </div>
                    </div>
                </div>
            `;
        });

        blogListContainer.innerHTML = html;
    }

    loadBlog(filename) {
        const blog = this.blogs.find(b => b.filename === filename);
        if (!blog) {
            this.renderBlogList();
            return;
        }

        // Update the URL hash
        if (window.location.hash.substring(1) !== filename) {
            window.location.hash = filename;
        }

        const backgroundSection = blog.background ? `
            <div class="background-section">
                <div class="background-header" onclick="this.parentElement.classList.toggle('expanded')">
                    <span class="background-title"></span>
                    <span class="background-toggle">▼</span>
                </div>
                <div class="background-content"></div>
            </div>
        ` : '';

        const postHtml = `
            <div class="blog-post">
                <h2></h2>
                <p class="blog-meta"></p>
                ${backgroundSection}
                <div class="blog-content" lang="${this.escapeHtml(blog.language)}">${blog.content}</div>
                <div class="blog-navigation">
                    <a href="#"></a>
                </div>
            </div>
        `;

        if (this.usesHexBoard()) {
            window.HexBoard.showPostPanel(postHtml);
        } else {
            const pageContent = document.querySelector('.page.active');
            if (pageContent) pageContent.innerHTML = postHtml;
        }
        this.updatePostLabels(blog);
    }

    updatePostLabels(blog) {
        const post = document.querySelector('.blog-post');
        if (!post) return;
        const text = SiteLanguage.text;
        const title = text(blog.titleEn, blog.titleZh);
        post.querySelector('h2').textContent = title;
        document.title = title + ' - ' + text('Yan Pan', '潘言');
        post.querySelector('.blog-meta').textContent = this.formatDate(blog.date);
        post.querySelector('.blog-navigation a').textContent = text('← Back to Writings', '← 返回文章目录');
        if (blog.background) {
            post.querySelector('.background-title').textContent = text('Background', '背景介绍');
            const background = post.querySelector('.background-content');
            background.lang = text('en', blog.backgroundZh ? 'zh-CN' : 'en');
            background.innerHTML = this.parseMarkdownContent(text(blog.background, blog.backgroundZh || blog.background));
        }
    }

    showBlogList() {
        // Clear the URL hash without retriggering if already empty
        if (window.location.hash) {
            window.location.hash = '';
        }

        if (this.usesHexBoard()) {
            this.renderBlogList();
            return;
        }

        const pageContent = document.querySelector('.page.active');
        if (pageContent && this.originalContent) {
            pageContent.innerHTML = this.originalContent;
            this.renderBlogList();
        }
    }

    formatDate(dateString) {
        // Parse the date string and create a date in local timezone
        const [year, month, day] = dateString.split('-');
        const date = new Date(year, month - 1, day); // month is 0-indexed
        return date.toLocaleDateString(document.documentElement.lang, {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    formatDateCondensed(dateString) {
        // Parse the date string and create a date in local timezone
        const [year, month, day] = dateString.split('-');
        const date = new Date(year, month - 1, day); // month is 0-indexed
        return date.toLocaleDateString(document.documentElement.lang, {
            month: '2-digit',
            year: '2-digit'
        });
    }

}

// Initialize blog system when DOM is loaded
let blogSystem;
document.addEventListener('DOMContentLoaded', function() {
    // Only initialize on writings page
    if (window.location.pathname.includes('writings.html')) {
        blogSystem = new BlogSystem();
    }
});
