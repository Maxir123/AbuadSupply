import React, { useEffect, useRef } from 'react';
import 'quill/dist/quill.snow.css';

const RichTextEditor = ({ value, onChange, className }) => {
  const containerRef = useRef(null); // Wrapper ref to catch ghost toolbars
  const quillInstance = useRef(null);
  
  // Track the latest onChange callback without triggering re-renders
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Create a fresh div for the editor on mount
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
            ['clean'] // Removes formatting
          ]
        }
      });

      quillInstance.current = quill;

      // Set initial value quietly
      if (value) {
        quill.root.innerHTML = value;
      }

      quill.on('text-change', () => {
        onChangeRef.current?.(quill.root.innerHTML);
      });
    });

    // 2. THE FIX: Cleanup function for React 18 Strict Mode
    // This completely destroys the old editor AND the ghost toolbars on unmount
    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = ''; 
      }
      quillInstance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty array ensures this only runs ONCE

  useEffect(() => {
    if (quillInstance.current && value !== undefined) {
      const currentHTML = quillInstance.current.root.innerHTML;
      // Prevent cursor jumping by only updating if external value differs from internal state
      if (currentHTML !== value && value !== `<p><br></p>`) {
        quillInstance.current.root.innerHTML = value || '';
      }
    }
  }, [value]);

  return (
    <div ref={containerRef} className={`rich-text-container w-full ${className || ''}`}>
      {/* Editor and toolbar will be safely injected and destroyed here */}

      {/* High-Density Mobile UI Styling */}
      <style jsx global>{`
        .rich-text-container {
          display: flex;
          flex-direction: column;
          border-radius: 0.375rem;
          background: #ffffff;
        }
        
        /* Compact toolbar for mobile */
        .rich-text-container .ql-toolbar.ql-snow {
          border-top-left-radius: 0.375rem;
          border-top-right-radius: 0.375rem;
          border-color: #e2e8f0; /* Matches Tailwind slate-200 */
          padding: 6px 8px;
          background: #f8fafc; /* Matches Tailwind slate-50 */
        }
        
        /* Typing area styling */
        .rich-text-container .ql-container.ql-snow {
          border-bottom-left-radius: 0.375rem;
          border-bottom-right-radius: 0.375rem;
          border-color: #e2e8f0;
          min-height: 100px;
          font-size: 0.875rem; /* Matches Tailwind text-sm */
          font-family: inherit;
        }
        
        .rich-text-container .ql-editor {
          min-height: 100px;
          padding: 10px 12px;
        }
        
        /* Hide default focus outlines */
        .rich-text-container .ql-editor:focus {
          outline: none;
        }
        
        /* Touch-friendly toolbar buttons */
        .rich-text-container .ql-toolbar button {
          width: 24px;
          height: 24px;
          padding: 2px;
        }
      `}</style>
    </div>
  );
};

export default RichTextEditor;