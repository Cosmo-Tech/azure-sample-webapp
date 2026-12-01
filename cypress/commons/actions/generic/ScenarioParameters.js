// Copyright (c) Cosmo Tech.
// Licensed under the MIT license.
import { GENERIC_SELECTORS } from '../../constants/generic/IdConstants';
import { stub } from '../../services/stubbing';
import { apiUtils as api } from '../../utils';
import { Scenarios } from '../generic';

// Get elements in scenario parameters panel
function getParametersTabs(timeout = 4) {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.tabs, { timeout: timeout * 1000 });
}
function getParametersAccordionSummary() {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.accordionSummary);
}
function getTabsErrorBadge(container) {
  return container.find('[data-cy=error-badge]').children('span');
}

// Generic get & set actions for scenario parameters
function getParameterContainer(id) {
  return cy.get(`[data-cy=${id}]`);
}
function getParameterValue(id) {
  return getParameterContainer(id).find(GENERIC_SELECTORS.genericComponents.basicInput.disabledInputValue);
}
function getParameterInput(id) {
  return getParameterContainer(id).find(GENERIC_SELECTORS.genericComponents.basicInput.input);
}
function getDateParameterInput(id) {
  return getParameterContainer(id).find(GENERIC_SELECTORS.genericComponents.basicInput.dateGroup);
}
function clearDateParameterInput(inputElementOrGetter) {
  const getElement = () => (typeof inputElementOrGetter === 'function' ? inputElementOrGetter() : inputElementOrGetter);
  getElement().click({ force: true });
  getElement().find('div').first().find('span[contenteditable="true"]').first().clear({ force: true });
}

function clearAndTypeInDateParameterInput(inputElement, value) {
  clearDateParameterInput(inputElement);
  inputElement.click({ force: true });

  // Typing delay must be 0 for Chrome, but something above 10 for electron
  let delay = 0;
  if (Cypress.browser.name === 'electron') delay = 100;
  inputElement.type('{backspace}' + value, { delay, force: true });
}

function typeInDateParameterInput(inputElement, value) {
  inputElement.click({ force: true });
  inputElement.type('{backspace}' + value, { delay: 1 });
}

function getDynamicParameterLoadingSpinner() {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.loadingSpinner);
}

function getDynamicValueErrorIcon() {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.dynamicValueErrorIcon);
}

function getDynamicParameterValueError(parameterId) {
  const selector = GENERIC_SELECTORS.scenario.parameters.dynamicValueErrorByParameterId.replace(
    '$PARAMETERID',
    parameterId
  );
  return cy.get(selector);
}

// TODO: add generic setters for scenario parameters input ()

//  - timeout: max time to wait before throwing an error (seconds)
function getParametersDiscardButton() {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.discardButton);
}
function getParametersConfirmDiscardButton() {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.dialogDiscardButton);
}
function getLaunchButton(timeout) {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.launchButton, timeout ? { timeout: timeout * 1000 } : undefined);
}
function getSaveButton(timeout) {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.saveButton, timeout ? { timeout: timeout * 1000 } : undefined);
}
function getStopScenarioRunButton(timeout) {
  return cy.get(
    GENERIC_SELECTORS.scenario.parameters.stopScenarioRunButton,
    timeout ? { timeout: timeout * 1000 } : undefined
  );
}
function getStopScenarioRunConfirmButton() {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.stopScenarioDialogButton2);
}
function getStopScenarioRunCancelButton() {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.stopScenarioDialogButton1);
}

function getParametersDiscardAndContinueButton() {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.dialogDiscardAndContinueButton);
}

function getParametersCancelDiscardAndContinueButton() {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.dialogDiscardAndContinueCancelButton);
}

function getNoParametersPlaceholder() {
  return cy.get(GENERIC_SELECTORS.scenario.parameters.noParametersPlaceholder);
}

// Actions around scenario parameters
function expandParametersAccordion() {
  getParametersAccordionSummary()
    .invoke('attr', 'aria-expanded')
    .then(($val) => {
      if ($val === 'false') {
        getParametersAccordionSummary().click();
      }
    });
}
function collapseParametersAccordion() {
  getParametersAccordionSummary()
    .invoke('attr', 'aria-expanded')
    .then(($val) => {
      if ($val === 'true') {
        getParametersAccordionSummary().click();
      }
    });
}

function discard() {
  getParametersDiscardButton().click();
  getParametersConfirmDiscardButton().click();
}

function discardAndContinue() {
  getParametersDiscardAndContinueButton().click();
}

function cancelDiscardAndContinue() {
  getParametersCancelDiscardAndContinueButton().click();
}

// Parameter 'options' is an object with the following properties:
//  - scenarioId: scenario id to provide to the interception of the "get scenario" query (default: undefined)
//  - runOptions: options to provide to the interception of the "get scenario run" query (default: undefined)
//  - saveAndLaunch: boolean defining whether the test will trigger a SAVE of the scenario parameters (default:
//    false); used only when stubbing is enabled, to add interception of scenario updates
//  - runnerUpdateOptions: options to provide to the interceptUpdateSimulationRunner interception, only used when
//    saveAndLaunch is true (default: undefined)
//  - getLaunchButtonTimeout: maximum timeout, in seconds, before raising an error when waiting for the launch button
//    to be enabled (default: 180)
//  - datasetPartEvents: list of objects describing dataset-related queries to intercept; for more details, see
//    the documentation of the interceptDatasetPartEvents function in apiUtils
function launch(options) {
  const expectedPollsCount = options?.runOptions?.expectedPollsCount ?? stub.getRunnerRunOptions().expectedPollsCount;
  const aliases = [
    options?.saveAndLaunch ? api.interceptUpdateSimulationRunner(options?.runnerUpdateOptions) : undefined,
    api.interceptStartRunner(options?.runOptions),
    api.interceptGetRunnerRunState(expectedPollsCount),
  ];
  options?.datasetsEvents?.reverse()?.forEach((datasetEvent) => {
    aliases.push(api.interceptCreateDataset({ id: datasetEvent.id, validateRequest: datasetEvent.onDatasetCreation }));
    aliases.push(api.interceptUpdateDataset({ id: datasetEvent.id, validateRequest: datasetEvent.onDatasetUpdate }));
    aliases.push(
      ...api.interceptUpdateDatasetSecurity({ id: datasetEvent.id, securityChanges: datasetEvent.securityChanges })
    );
  });
  aliases.push(...api.interceptDatasetPartEvents(options?.datasetPartEvents));
  getLaunchButton(options?.getLaunchButtonTimeout ?? 180)
    .should('not.be.disabled')
    .click();
  api.waitAliases(aliases, { timeout: 60 * 1000 });
}

// Parameter 'options' is an object with the following properties:
//  - skipBackdropWait: whether the action must wait for the loading backdrop to become visible (false to skip this
//    step)
//  - wait: whether the action must wait for the update request interception (true by default). Set this option to false
//    if you want to handle the request interception in your test or if you want to ignore it.
//  - updateOptions: options to provide to the interception of the "scenario update" query (default: undefined)
//  - datasetPartEvents: list of objects describing dataset-related queries to intercept; for more details, see
//    the documentation of the interceptDatasetPartEvents function in apiUtils
const RUNNER_SAVE_TIMEOUT_IN_SECONDS = 10;
function save(options = {}) {
  const aliases = [];
  aliases.push(...api.interceptDatasetPartEvents(options?.datasetPartEvents));
  aliases.push(api.interceptUpdateSimulationRunner(options?.updateOptions));

  getSaveButton().should('not.be.disabled').click();

  // Note: do not check that backdrop/spinner are visible, it leads to flaky tests. Instead, only check that the dialog
  // is closed, and then that the backdrop/spinner are not visible
  if (options?.wait !== false) {
    Scenarios.getScenarioCreationDialog(RUNNER_SAVE_TIMEOUT_IN_SECONDS).should('not.exist');
    Scenarios.getScenarioLoadingSpinner(RUNNER_SAVE_TIMEOUT_IN_SECONDS).should('not.be.visible');
    Scenarios.getScenarioBackdrop(10).should('not.be.visible');
    api.waitAliases(aliases, { timeout: 10 * 1000 });
  } else return aliases;
}

function cancelRun(confirm = true) {
  const reqStopScenarioRunAlias = confirm && api.interceptStopRunner();
  getStopScenarioRunButton().click({ force: true });
  if (confirm) {
    getStopScenarioRunConfirmButton().click({ force: true });
    api.waitAlias(reqStopScenarioRunAlias);
  } else getStopScenarioRunCancelButton().click({ force: true });
}

function waitForScenarioRunEnd(timeout = 300) {
  getStopScenarioRunButton().should('be.visible');
  getStopScenarioRunButton(timeout).should('not.exist');
}

// Actions on input components
function getInputValue(inputElement) {
  return inputElement.invoke('attr', 'value');
}
function getTextField(textElement) {
  return textElement.invoke('text');
}

export const ScenarioParameters = {
  getParametersTabs,
  getParametersAccordionSummary,
  getParameterContainer,
  getParameterValue,
  getParameterInput,
  getDateParameterInput,
  clearDateParameterInput,
  clearAndTypeInDateParameterInput,
  typeInDateParameterInput,
  getParametersDiscardButton,
  getParametersConfirmDiscardButton,
  getLaunchButton,
  getSaveButton,
  getStopScenarioRunButton,
  getStopScenarioRunConfirmButton,
  getStopScenarioRunCancelButton,
  getNoParametersPlaceholder,
  expandParametersAccordion,
  collapseParametersAccordion,
  discard,
  launch,
  save,
  cancelRun,
  waitForScenarioRunEnd,
  getInputValue,
  getTextField,
  discardAndContinue,
  cancelDiscardAndContinue,
  getParametersDiscardAndContinueButton,
  getParametersCancelDiscardAndContinueButton,
  getTabsErrorBadge,
  getDynamicParameterLoadingSpinner,
  getDynamicValueErrorIcon,
  getDynamicParameterValueError,
};
