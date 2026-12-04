/// <reference path = "../../cypress_shared/index.d.ts" />
import '../../cypress_shared/commands'

Cypress.Keyboard.defaults({
  keystrokeDelay: 0,
})

export enum UserType {
  PO = 'PO',
  SPO = 'SPO',
  ACO = 'ACO',
  PPCS = 'PPCS'
}

const userNamePo = Cypress.env('USERNAME_PO')
const passwordPo = Cypress.env('PASSWORD_PO')

const userNameSpo = Cypress.env('USERNAME_SPO')
const passwordSpo = Cypress.env('PASSWORD_SPO')

const userNameAco = Cypress.env('USERNAME_ACO')
const passwordAco = Cypress.env('PASSWORD_ACO')

const userNamePpcs = Cypress.env('USERNAME_PPCS')
const passwordPpcs = Cypress.env('PASSWORD_PPCS')

const getUserDetails = function (url: string, userType: UserType) {
  let userDetails = {}
  cy.visit('/account-details')
  cy.getText('name').then(text => {
    userDetails['name'] = text
  })
  cy.getText('username').then(text => {
    userDetails['username'] = text
  })
  cy.getText('email').then(text => {
    userDetails['email'] = text
  })
  cy.visit(url)
  cy.on("uncaught:exception", (e, runnable) => {
    console.log("uncaught:exception error", e)
    console.log("runnable", runnable)
    console.log("error", e.message)
    return false
  });
  return cy.wrap(userDetails).as(UserType[userType])
}

Cypress.Commands.add('visitPage', (url, isSpoUser = false) => {
  cy.clearCookies()
  cy.visit(url)
  cy.pageHeading().should('equal', 'Sign in')
  checkForNomisLogin()
  cy.get('#username').type(isSpoUser ? userNameSpo : userNamePo, { log: false })
  cy.get('#password').type(isSpoUser ? passwordSpo : passwordPo, { log: false })
  cy.get('#submit').click()
  getUserDetails(url, isSpoUser ? UserType.SPO : UserType.PO)
})

const resolveUserDetails: (userType: UserType) => { username: string, password: string } = (userType) => {
  switch (userType) {
    case UserType.ACO:
      return { username: userNameAco, password: passwordAco }
    case UserType.SPO:
      return { username: userNameSpo, password: passwordSpo }
    case UserType.PPCS:
      return { username: userNamePpcs, password: passwordPpcs }
    case UserType.PO:
    default:
      return { username: userNamePo, password: passwordPo }
  }
}

Cypress.Commands.add('visitPageAndLogin', function (url, userType = UserType.PO) {
  cy.clearCookies()
  cy.visit(url)
  cy.pageHeading().should('equal', 'Sign in')
  const userDetails = resolveUserDetails(userType)
  checkForNomisLogin()
  cy.get('#username').type(userDetails.username)
  cy.get('#password').type(userDetails.password, { log: false })
  cy.get('#submit').click()
  acceptAcceptableUseStatement()
  skipEmailVerification()
  getUserDetails(url, userType)
})

const checkForNomisLogin = () => {
  cy.get('body').then($body => {
    const newLoginScreen = $body.find('h2').toArray().some(heading => heading.textContent?.trim() === 'Private prison and non-HMPPS staff')
    if (newLoginScreen) {
      cy.contains('a#sign-in-other').click()
      cy.pageHeading().should('equal', 'Sign in with a NOMIS, nDelius or partner organisation account')
    }
  })
}

const skipEmailVerification = () => {
  cy.get('body').then($body => {
    const $heading = $body.find('h1.govuk-heading-l')
    if ($heading.text().trim() === 'Verify your email address') {
      $body.find('input#cancel').trigger('click')
    }
  })
}

const acceptAcceptableUseStatement = () => {
  cy.get('body').then($body => {
    const $heading = $body.find('h1.govuk-heading-l')
    if ($heading.text().trim() === 'Acceptable use statement') {
      $body.find('input#accept_terms').trigger('click')
      $body.find('button#accept-terms').trigger('click')
    }
  })
}
