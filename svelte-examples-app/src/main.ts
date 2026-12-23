import { mount } from 'svelte';
import 'keystone-dashboard-layout-svelte/style.css';
import App from './App.svelte';
import './style.css';

mount(App, { target: document.getElementById('app') as HTMLElement });
