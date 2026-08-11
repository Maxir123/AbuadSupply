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

      const qlContainer = quill.root.parentElement;

      // Re-applied on init AND every text-change (paste resets height otherwise)
      const applyHeightLock = () => {
        quill.root.style.height    = 'auto';   // override Quill's height:100%
        quill.root.style.minHeight = '110px';
        quill.root.style.maxHeight = '260px';
        quill.root.style.overflowY = 'auto';
        if (qlContainer) {
          qlContainer.style.maxHeight = '260px';
          qlContainer.style.overflow  = 'hidden';
          
          // JS-level fix for the clipboard stretching bug (bypasses CSS cache)
          const clipboard = qlContainer.querySelector('.ql-clipboard');
          if (clipboard) {
            clipboard.style.position = 'fixed';
            clipboard.style.left = '-100000px';
            clipboard.style.top = '0';
            clipboard.style.width = '1px';
            clipboard.style.height = '1px';
            clipboard.style.maxHeight = '1px';
            clipboard.style.overflow = 'hidden';
            clipboard.style.opacity = '0';
          }
        }
      };

      // Apply immediately after init
      applyHeightLock();

      if (value) {
        quill.root.innerHTML = value;
        // Re-apply after setting initial content (innerHTML resets inline styles)
        applyHeightLock();
      }

      quill.on('text-change', () => {
        // Re-apply after every change — paste triggers text-change and Quill
        // can recalculate layout, resetting the height constraint
        applyHeightLock();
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
          background: #ffffff;
          border-radius: 0.5rem;
          border: 1px solid #e5e7eb;
          overflow: hidden;
        }

        /* Toolbar */
        .rich-text-editor-responsive .ql-toolbar.ql-snow {
          border: none;
          border-bottom: 1px solid #e5e7eb;
          background: #f9fafb;
          padding: 0.25rem 0.5rem;
        }

        /* Container */
        .rich-text-editor-responsive .ql-container.ql-snow {
          border: none;
          background: #ffffff;
          font-size: 0.75rem;
        }

        /* Editor – height locking is in globals.css */
        .rich-text-editor-responsive .ql-editor {
          padding: 0.5rem 0.75rem;
          font-family: inherit;
          line-height: 1.5;
        }

        /* Images */
        .rich-text-editor-responsive .ql-editor img {
          max-width: 100%;
          height: auto;
          border-radius: 0.375rem;
          margin: 0.5rem 0;
          display: block;
        }

        /* Toolbar buttons */
        .rich-text-editor-responsive .ql-toolbar button {
          width: 28px;
          height: 28px;
          padding: 2px;
        }
        .rich-text-editor-responsive .ql-toolbar .ql-formats {
          margin-right: 0.25rem;
        }

        @media (min-width: 640px) {
          .rich-text-editor-responsive .ql-toolbar.ql-snow {
            padding: 0.375rem 0.75rem;
          }
          .rich-text-editor-responsive .ql-container.ql-snow {
            font-size: 0.875rem;
          }
          .rich-text-editor-responsive .ql-editor {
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
            font-size: 1rem;
          }
          .rich-text-editor-responsive .ql-editor {
            padding: 1rem 1.25rem;
          }
          .rich-text-editor-responsive .ql-toolbar button {
            width: 34px;
            height: 34px;
          }
        }

        .rich-text-editor-responsive .ql-editor:focus {
          outline: none;
        }
      `}</style>
    </div>
  );
};

export default RichTextEditor;