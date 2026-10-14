import {defineConfig} from 'vite';

export default defineConfig({
 // Browser test profiles contain files locked by Windows; they are not app sources.
 server:{watch:{ignored:['**/tmp/**','**/output/**']}}
});
