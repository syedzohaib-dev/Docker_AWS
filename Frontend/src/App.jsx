import React, { useMemo, useEffect, useState, use } from 'react';
import { Editor } from '@monaco-editor/react';
import { MonacoBinding } from 'y-monaco';
import { useRef } from 'react';
import * as Y from 'yjs';
import { SocketIOProvider } from 'y-socket.io';

const App = () => {
  const [userName, setUserName] = useState(() => {
    return new URLSearchParams(window.location.search).get("username") || "";
  });
  const [users, setUsers] = useState([])
  const editorRef = useRef(null);
  const ydoc = useMemo(() => new Y.Doc(), []);
  const yText = useMemo(() => ydoc.getText('monaco'), [ydoc]);

  const handleMount = (editor) => {
    editorRef.current = editor;
    new MonacoBinding(
      yText,
      editorRef.current.getModel(),
      new Set([editorRef.current]),

    )


  }
  const handleJoin = (e) => {
    e.preventDefault();

    const name = e.target.username.value;

    if (name.trim() === "") {
      alert("Please enter a valid name");
      return;
    }

    setUserName(name);
    window.history.pushState({}, '', "?username=" + e.target.username.value);

  };

  useEffect(() => {
    if (userName) {
      const provider = new SocketIOProvider('http://localhost:3000', 'monaco-demo', ydoc, {
        autoConnect: true,
      });
      provider.awareness.setLocalStateField('user', { userName })
      const states = Array.from(provider.awareness.getStates().values());
      console.log(states)
      setUsers(states.filter(user => user && user.userName).map(state => state.user));
      provider.awareness.on('change', () => {
        const states = Array.from(provider.awareness.getStates().values());
        setUsers(states.filter(state => state.user && state.user.userName).map(state => state.user));
      })

      function handleBeforeUnload() { provider.awareness.setLocalStateField('user', null) }
      window.addEventListener('beforeunload', handleBeforeUnload);




      return () => {

        provider.disconnect();
        window.removeEventListener('beforeunload', handleBeforeUnload);
      }
    }
  }, [
    userName
  ])

  if (!userName) {
    return (
      <main className='flex min-h-screen p-2 bg-gray-800 justify-center items-center'>
        <form
          onSubmit={handleJoin}
          className="flex flex-col gap-4"
        >
          <input
            type="text"
            placeholder="Enter your name..."
            className="p-2 rounded-lg bg-gray-500 text-white"
            name="username"
          />

          <button
            type="submit"
            className="p-2 rounded-lg bg-amber-50 text-gray-950"
          >
            Join
          </button>
        </form>
      </main>
    )
  }
  return (
    <main className="flex min-h-screen p-2 bg-white">

      {/* Left Aside */}
      <aside className="w-64 bg-gray-900 text-white p-5 mr-2">

        <h2 className="text-2xl font-bold mb-6">Users</h2>

        <ul className="space-y-4">
          {
            users.map((user, index) => {
              return (<li key={index} className="cursor-pointer text-gray-800 font-semibold border border-gray-300  rounded-md bg-gray-300 text-center">
                {user.userName}
              </li>
              )
            })
          }


        </ul>
      </aside>

      {/* Right Section */}
      <section className="flex-1 bg-gray-800">
        <Editor
          height="100%"
          defaultLanguage="javascript"
          defaultValue="// Start coding..."
          theme='vs-dark'
          onMount={handleMount}
        />
      </section>

    </main>
  )
}

export default App