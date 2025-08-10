const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.gbi6src.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // await client.connect();
    console.log("✅ Connected to MongoDB");

    const db = client.db('restaurantCode');
    const foodsCollection = db.collection('foods');
    const ordersCollection = db.collection('orders');

    // Home Route
    app.get('/', (req, res) => {
      res.send('Restaurant Code Cooking Server is Running!');
    });

    // Get all foods
    app.get('/api/foods', async (req, res) => {
      const foods = await foodsCollection.find().toArray();
      res.send(foods);
    });

    // Get single food by ID
    app.get('/api/foods/:id', async (req, res) => {
      const { id } = req.params;
      if (!ObjectId.isValid(id)) return res.status(400).send({ error: 'Invalid food ID' });

      const food = await foodsCollection.findOne({ _id: new ObjectId(id) });
      if (!food) return res.status(404).send({ error: 'Food not found' });

      res.send(food);
    });

    // Get foods by user email
    app.get('/api/my-foods', async (req, res) => {
      const email = req.query.email;
      if (!email) return res.status(400).send({ error: 'Email is required' });

      try {
        const foods = await foodsCollection.find({ addedByEmail: email }).toArray();
        res.send(foods);
      } catch (err) {
        console.error(err);
        res.status(500).send({ error: "Failed to get your foods" });
      }
    });

    // Add new food (set default purchaseCount to 0)
    app.post('/api/foods', async (req, res) => {
      const food = req.body;
      food.purchaseCount = food.purchaseCount || 0; // ensure default
      const result = await foodsCollection.insertOne(food);
      res.send(result);
    });

    // Update food by ID
    app.put('/api/foods/:id', async (req, res) => {
      const { id } = req.params;
      if (!ObjectId.isValid(id)) return res.status(400).send({ error: 'Invalid food ID' });

      const updatedData = req.body;
      const result = await foodsCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updatedData }
 

      );
      res.send(result);
    });

    // Place an order & update purchaseCount
    app.post('/api/orders', async (req, res) => {
      const order = req.body;
      const { foodId, quantity } = order;

      // Step 1: insert order
      const result = await ordersCollection.insertOne(order);

      // Step 2: update purchase count
      if (foodId && quantity) {
        await foodsCollection.updateOne(
          { _id: new ObjectId(foodId) },
          { $inc: { purchaseCount: parseInt(quantity) } }
        );
      }

      res.send(result);
    });

    // Get orders by email
    app.get('/api/orders', async (req, res) => {
      const email = req.query.email;
      if (!email) return res.status(400).send({ error: 'Email is required' });

      const orders = await ordersCollection.find({ buyerEmail: email }).toArray();
      res.send(orders);
    });

    // Delete order by ID
    app.delete('/api/orders/:id', async (req, res) => {
      const { id } = req.params;
      if (!ObjectId.isValid(id)) return res.status(400).send({ error: 'Invalid order ID' });

      const result = await ordersCollection.deleteOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    //  Top 6 Foods by purchaseCount
    app.get('/api/top-foods', async (req, res) => {
      try {
        const topFoods = await foodsCollection
          .find()
          .sort({ purchaseCount: -1 }) // high to low
          .limit(6)
          .toArray();
        res.send(topFoods);
      } catch (err) {
        console.error(err);
        res.status(500).send({ error: "Failed to load top foods" });
      }
    });

  } catch (err) {
    console.error('❌ Server Error:', err);
  }
}
run();

app.listen(port, () => {
  console.log(` Server running at http://localhost:${port}`);
});

 app.get("/", (req, res) => {
   res.send(" API is running!");
 });
