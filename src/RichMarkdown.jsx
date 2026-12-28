import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { textFromTree } from './vault.js';

export default function RichMarkdown({ children }) {
  return (
    <div className="markdown-body" dir="auto">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          pre: ({ children: codeChildren }) => <CodeFrame>{codeChildren}</CodeFrame>,
          a: ({ href, children: linkChildren }) => (
            <a href={href} target="_blank" rel="noreferrer">{linkChildren}</a>
          ),
          code: ({ children: codeChildren, className, ...props }) => (
            <code className={className} dir="ltr" {...props}>{codeChildren}</code>
          ),
        }}
      >
        {children || ''}
      </ReactMarkdown>
    </div>
  );
}

function CodeFrame({ children }) {
  const code = Array.isArray(children) ? children[0] : children;
  const language = code?.props?.className?.match(/language-([\w-]+)/)?.[1] || 'code';
  const text = textFromTree(code?.props?.children).replace(/\n$/, '');
  const [copied, setCopied] = useState(false);

  async function copyCode(event) {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="code-frame" dir="ltr">
      <div className="code-toolbar">
        <span className="code-language">{language}</span>
        <button className="copy-code" type="button" onClick={copyCode} aria-label="نسخ الكود">
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? 'تم النسخ' : 'نسخ الكود'}</span>
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
}
