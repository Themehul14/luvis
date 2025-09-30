/**
 * LUVIS Mobile App
 * Entry point for React Native application
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './package.json';

AppRegistry.registerComponent(appName, () => App);
