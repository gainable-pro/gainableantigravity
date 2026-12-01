/**
 * Sanitizes article HTML before rendering with dangerouslySetInnerHTML.
 * Preserves all legitimate SEO formatting, headings, lists, links, images, and Tailwind classes,
 * while stripping executable scripts, dangerous embeds, event handlers (onerror/onclick/...),
 * and javascript:/vbscript:/data:text/html URIs.
 */
export function sanitizeArticleHtml(dirty: string): string {
    if (!dirty || typeof dirty !== "string") return "";

    return dirty
        // 1. Remove dangerous container tags and their contents
        .replace(/<\s*(script|iframe|object|embed|applet|meta|link|base|form)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
        // 2. Remove self-closing or unclosed dangerous tags
        .replace(/<\s*\/?\s*(script|iframe|object|embed|applet|meta|link|base|form|input|button|textarea)\b[^>]*\/?>/gi, "")
        // 3. Remove inline event handler attributes (onload=, onerror=, onclick=, etc.)
        .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        // 4. Neutralize javascript:, vbscript:, and data:text/html protocols in href/src/xlink:href/formaction
        .replace(
            /(\b(?:href|src|xlink:href|action|formaction)\s*=\s*)(["']?)\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^"'\s>]*/gi,
            "$1$2#"
        );
}
