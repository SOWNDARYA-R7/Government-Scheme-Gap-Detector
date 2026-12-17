
const {
  evaluateOldAgePensionEligibility
} = require("./services/eligibilityService");

const testCitizens = [
  {
    name: "Test Citizen A",
    age: 68,
    isDestitute: true,
    isBpl: true
  },
  {
    name: "Test Citizen B",
    age: 65,
    isDestitute: null,
    isBpl: true
  },
  {
    name: "Test Citizen C",
    age: 55,
    isDestitute: true,
    isBpl: true
  }
];

testCitizens.forEach((citizen) => {
  console.log("\nCitizen:", citizen.name);

  const result = evaluateOldAgePensionEligibility(citizen);

  console.log(JSON.stringify(result, null, 2));
});
