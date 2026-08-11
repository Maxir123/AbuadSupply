import React, { useEffect, useRef } from 'react';
import 'quill/dist/quill.snow.css';

const RichTextEditor = ({ value, onChange, className }) => {
  const containerRef = useRef(null);
  const quillInstance = useRef(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [ onChange ]);

  useEffect(() => {
    if (!containerRef.current) return;

    const editorDiv = document.createElement('div');
    containerRef.current.appendChild(editorDiv);

    import('quill').then((QuillModule) => {
      const Quill = QuillModule.default || QuillModule;
      
      const quill = new Quill(editorDiv, {
        theme: 'snow',
        modules: {
          toolbar: [
            ['bold', 'italic', 'underline'],
            ['link', 'image'],
            ['clean'],
          ],
        },
      });

      quillInstance.current = quill;

      if (value) {
        quill.root.innerHTML = value;
      }

      quill.on('text-change', () => {
        onChangeRef.current?.(quill.root.innerHTML);
      });
    });

    const container = containerRef.current;
    return () => {
      if (container) {
        container.innerHTML = '';
      }
      quillInstance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (quillInstance.current && value !== undefined) {
      const currentHTML = quillInstance.current.root.innerHTML;
      if (currentHTML !== value && value !== `<p><br></p>`) {
        quillInstance.current.root.innerHTML = value || '';
      }
    }
  }, [value]);

  return (
    <div ref={containerRef} className={`rich-text-editor-responsive w-full ${className || ''}`}>
      <style jsx global>{`
        .rich-text-editor-responsive {
          display: flex;
          flex-direction: column;
          background: #ffffff; /* solid white */
          border-radius: 0.5rem;
          border: 1px solid #e5e7eb; /* gray-200 */
          overflow: hidden;
        }

        /* Toolbar – solid background, responsive padding & button sizes */
        .rich-text-editor-responsive .ql-toolbar.ql-snow {
          border: none;
          border-bottom: 1px solid #e5e7eb;
          background: #f9fafb; /* gray-50 – still solid */
          padding: 0.25rem 0.5rem; /* base mobile */
        }

        /* Editor container – solid white background. No max-height/overflow
           here on purpose: a nested overflow-y:auto region whose content
           changes via Quill's contentEditable mutations is what caused the
           "looks broken until you scroll" bug — Chromium can leave that
           kind of region visually stale until any scroll forces a repaint.
           Letting the box grow naturally with the page removes the nested
           scroll region entirely, so there's nothing left to go stale. */
        .rich-text-editor-responsive .ql-container.ql-snow {
          border: none;
          background: #ffffff;
          min-height: 80px; /* mobile default */
          font-size: 0.75rem; /* mobile */
        }

        .rich-text-editor-responsive .ql-editor {
          min-height: 80px;
          padding: 0.5rem 0.75rem;
          font-family: inherit;
          line-height: 1.5;
        }

        /* Quill's default image handler embeds images at native resolution
           with no size constraint — without this, a normal photo blows out
           of the editor box instead of scaling to fit. */
        .rich-text-editor-responsive .ql-editor img {
          max-width: 100%;
          height: auto;
          border-radius: 0.375rem;
          margin: 0.5rem 0;
          display: block;
        }

        /* Toolbar buttons – touch‑friendly on mobile */
        .rich-text-editor-responsive .ql-toolbar button {
          width: 28px;
          height: 28px;
          padding: 2px;
        }

        .rich-text-editor-responsive .ql-toolbar .ql-formats {
          margin-right: 0.25rem;
        }

        /* ── Responsive breakpoints ── */
        @media (min-width: 640px) {
          .rich-text-editor-responsive .ql-toolbar.ql-snow {
            padding: 0.375rem 0.75rem;
          }
          .rich-text-editor-responsive .ql-container.ql-snow {
            min-height: 120px;
            font-size: 0.875rem;
          }
          .rich-text-editor-responsive .ql-editor {
            min-height: 120px;
            padding: 0.75rem 1rem;
          }
          .rich-text-editor-responsive .ql-toolbar button {
            width: 30px;
            height: 30px;
          }
        }

        @media (min-width: 1024px) {
          .rich-text-editor-responsive .ql-toolbar.ql-snow {
            padding: 0.5rem 1rem;
          }
          .rich-text-editor-responsive .ql-container.ql-snow {
            min-height: 160px;
            font-size: 1rem;
          }
          .rich-text-editor-responsive .ql-editor {
            min-height: 160px;
            padding: 1rem 1.25rem;
          }
          .rich-text-editor-responsive .ql-toolbar button {
            width: 34px;
            height: 34px;
          }
        }

        /* Remove Quill’s default focus outlines, keep clean */
        .rich-text-editor-responsive .ql-editor:focus {
          outline: none;
        }
      `}</style>
    </div>
  );
};

export default RichTextEditor;