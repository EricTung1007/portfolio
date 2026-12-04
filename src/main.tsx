import {createRoot} from 'react-dom/client';
import App,{getView} from './App.js';
import {postsReady,viewNeedsPosts} from './posts.js';
const mount=()=>createRoot(document.getElementById('root')!).render(<App/>);
// A deep link to Weekly or an article waits for the article chunk; every other start view paints at once.
if(viewNeedsPosts(getView()))postsReady.catch(()=>{}).then(mount);else mount();
