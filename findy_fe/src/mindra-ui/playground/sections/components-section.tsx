import { ButtonDemo, ChoiceDemo, FeedbackDemo, NavigationDemo } from './component-demos';
import { FormDemo } from './form-demo';
import { Section } from './section';
import { VoucherDemo } from './voucher-demo';

/** Every mindra-ui component with its Figma variants and states. */
export const ComponentsSection = () => (
  <Section title="Components">
    <h3 className="mindra-text-sm-semibold">Buttons</h3>
    <ButtonDemo />
    <h3 className="mindra-text-sm-semibold">Form</h3>
    <FormDemo />
    <h3 className="mindra-text-sm-semibold">Entry inputs (voucher form)</h3>
    <VoucherDemo />
    <h3 className="mindra-text-sm-semibold">Checkbox, Switch, Badge</h3>
    <ChoiceDemo />
    <h3 className="mindra-text-sm-semibold">Tabs, Tooltip</h3>
    <NavigationDemo />
    <h3 className="mindra-text-sm-semibold">Callout, Dialog</h3>
    <FeedbackDemo />
  </Section>
);
