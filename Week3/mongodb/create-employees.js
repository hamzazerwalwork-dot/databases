const { MongoClient } = require("mongodb");
const { MONGO_DEFAULT_URL, withMongoClient } = require("../../shared/mongo-connection.cjs");

async function seedDatabase() {
  await withMongoClient(new MongoClient(MONGO_DEFAULT_URL), async (client) => {
    const emp1 = {
      Id: 101,
      Name: "Mohammed Ali",
      Salary: 4500,
      department: "Testing",
    };
    const result1 = await client
      .db("company")
      .collection("employees")
      .insertOne(emp1);
    console.log(result1);

    const emp2 = { Id: 103, Work: "Sell cakes", Salary: 500 };
    const result2 = await client
      .db("company")
      .collection("employees")
      .insertOne(emp2);
    console.log(result2);
  });
}

seedDatabase();
