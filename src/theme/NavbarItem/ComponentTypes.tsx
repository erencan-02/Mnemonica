// Swizzled to register custom navbar item types, usable in docusaurus.config.ts as `type: 'custom-…'`.
import ComponentTypes from '@theme-original/NavbarItem/ComponentTypes';
import type {ComponentTypesObject} from '@theme/NavbarItem/ComponentTypes';
import SettingsNavbarItem from '@site/src/components/Settings';

const CustomComponentTypes: ComponentTypesObject = {
  ...ComponentTypes,
  'custom-settings': SettingsNavbarItem,
};

export default CustomComponentTypes;
