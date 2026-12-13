<template>
  <div>
    <q-layout view="hHh lpr fff" style="max-height: calc(100vh - 52px); min-height: calc(100vh - 52px);">
      <q-header style="height: 52px; background-color: #082336;">
        <q-toolbar>
           <q-toolbar-title style="display: flex; align-items: center; justify-content: flex-start; padding-right: 40px">
            <img class="header-logo" src="./assets/misc/static/logo.png" alt="AlmaLinux">
            <span class="header-text" style="margin-left: 10px; color: white; display: flex; align-items: center;">AlmaLinux Errata</span>
          </q-toolbar-title>
          <q-space></q-space>
          <q-btn stretch flat label="Home" href="https://almalinux.org/" no-caps class="header-link"></q-btn>
          <q-btn stretch flat label="Wiki" href="https://wiki.almalinux.org/" no-caps class="header-link"></q-btn>
          <q-btn stretch flat label="Chat" href="https://chat.almalinux.org/" no-caps class="header-link"></q-btn>
          <q-btn stretch flat label="GitHub" href="https://github.com/AlmaLinux" no-caps class="header-link" style="margin-right: 20px"></q-btn>
        </q-toolbar>
      </q-header>
      <q-page-container style="padding-top: initial;">
        <ErrataMainPage />
      </q-page-container>
    </q-layout>
  </div>
</template>

<script>
import ErrataMainPage from './components/ErrataMainPage.vue'
import { setCssVar } from 'quasar'
setCssVar('primary', '#082336')
export default {
  name: 'App',
  components: {
    ErrataMainPage
  }
}
</script>

<style lang="css">
:root {
  /* Montserrat is used everywhere (it is also the Quasar font, see
     quasar.variables.sass), with the same fallbacks as almalinux.org. */
  --al-font-heading: montserrat, -apple-system, system-ui, "segoe ui", roboto, oxygen-sans, ubuntu, cantarell, "helvetica neue", arial, sans-serif, "apple color emoji", "segoe ui emoji", "segoe ui symbol";
}
#app {
  /* thinner text on macOS, same as the errata pages */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: #2c3e50;
  margin-top: 52px;
}
.header-logo {
  /* A whole number of pixels, which also lands on whole pixels when centered
     in the toolbar: the logo is then drawn exactly the same here and on the
     errata pages (public/assets/images-style.css). */
  height: 36px;
  width: 36px;
  margin-right: 0.8rem;
}
.header-text {
  /* like the brand of the almalinux.org navigation bar */
  font-family: var(--al-font-heading);
  margin-left: 10px;
  color: white;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: normal;
  display: flex;
  align-items: center;
  line-height: normal; 
}
.q-btn.header-link {
  /* like the links of the almalinux.org navigation bar */
  font-family: var(--al-font-heading);
  font-size: 15px;
  font-weight: 500;
}

@media (max-width: 900px) {
    .q-toolbar {
        padding-top: 0; 
        padding-bottom: 0; 
        justify-content: flex-start; 
    }
    .q-toolbar-title {
        display: flex;
        align-items: center;
        margin-right: 10px; 
    }
     .header-text {
        display: none !important; 
    }
    .q-btn.header-link {
        font-size: 0.8rem; 
        padding: 0.3rem 0.5rem; 
    }
    .q-toolbar q-btn:last-child {
        margin-right: 20px !important; 
    }
}
@media (max-width: 420px) {
    .header-logo {
        width: 80px; 
        margin-right: 5px; 
    }
    .q-btn.header-link {
        font-size: 0.6rem;
        padding: 0.3rem;
    }
    .header-text {
        display: none !important; 
    }
}
</style>
