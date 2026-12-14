import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const correctHeroImage = 'C:/Users/Forgeindiaconnect/.gemini/antigravity-ide/brain/d8462177-e9ee-406b-a13e-542e3c83f059/college_campus_hero_1791805827516.jpg';
try {
  if (fs.existsSync(correctHeroImage)) {
    fs.copyFileSync(correctHeroImage, path.resolve(__dirname, 'public/college_campus_hero.jpg'));
    fs.copyFileSync(correctHeroImage, path.resolve(__dirname, 'public/campus_hero_bg.jpg'));
    fs.copyFileSync(correctHeroImage, path.resolve(__dirname, 'public/campus_bg.png'));
    console.log('✅ Exact reference modern college campus hero image synced to public!');
  }
  const generatedHeroBannerArt = 'C:/Users/Forgeindiaconnect/.gemini/antigravity/brain/bb444b35-11e8-409a-ab5b-fd9bfa179a0d/college_hero_banner_1797235007856.jpg';
  if (fs.existsSync(generatedHeroBannerArt)) {
    fs.copyFileSync(generatedHeroBannerArt, path.resolve(__dirname, 'public/hero_banner_art.jpg'));
    console.log('✅ Exact Hero student & campus illustration synced to public/hero_banner_art.jpg!');
  }
  const generatedAboutArt = 'C:/Users/Forgeindiaconnect/.gemini/antigravity/brain/bb444b35-11e8-409a-ab5b-fd9bfa179a0d/about_campus_bus_clean_1797235407446.jpg';
  if (fs.existsSync(generatedAboutArt)) {
    fs.copyFileSync(generatedAboutArt, path.resolve(__dirname, 'public/about_campus_bus.jpg'));
    console.log('✅ Exact About campus & bus illustration synced to public/about_campus_bus.jpg!');
  }
  const generatedCloudArt = 'C:/Users/Forgeindiaconnect/.gemini/antigravity/brain/bb444b35-11e8-409a-ab5b-fd9bfa179a0d/multitenant_cloud_clean_1797235914722.jpg';
  if (fs.existsSync(generatedCloudArt)) {
    fs.copyFileSync(generatedCloudArt, path.resolve(__dirname, 'public/multitenant_cloud.jpg'));
    console.log('✅ Exact Multi-Tenant cloud illustration synced to public/multitenant_cloud.jpg!');
  }
  const generatedRoleAvatars = 'C:/Users/Forgeindiaconnect/.gemini/antigravity/brain/bb444b35-11e8-409a-ab5b-fd9bfa179a0d/role_avatars_pack_1797236664026.jpg';
  if (fs.existsSync(generatedRoleAvatars)) {
    fs.copyFileSync(generatedRoleAvatars, path.resolve(__dirname, 'public/role_avatars_pack.jpg'));
    console.log('✅ 11 3D Role Avatars synced to public/role_avatars_pack.jpg!');
  }
  const generatedLoginRightBg = 'C:/Users/Forgeindiaconnect/.gemini/antigravity/brain/267a9788-1c79-4dfb-b8f8-828ccad4e500/login_right_cream_bg_1797239530830.jpg';
  if (fs.existsSync(generatedLoginRightBg)) {
    fs.copyFileSync(generatedLoginRightBg, path.resolve(__dirname, 'public/login_right_bg.jpg'));
    console.log('✅ Login right-panel watermark synced to public/login_right_bg.jpg!');
  }
  const generatedLoginCampusLeft = 'C:/Users/Forgeindiaconnect/.gemini/antigravity/brain/267a9788-1c79-4dfb-b8f8-828ccad4e500/login_campus_left_clean_1797239431023.jpg';
  if (fs.existsSync(generatedLoginCampusLeft)) {
    fs.copyFileSync(generatedLoginCampusLeft, path.resolve(__dirname, 'public/login_campus_left.jpg'));
    console.log('✅ Login left-panel campus image synced to public/login_campus_left.jpg!');
  }
} catch (e) {
  console.warn('Could not copy hero image:', e);
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
