import express from 'express';
import cors from 'cors';
const app =express();
const port = process.env.PORT || 3000;
import { MongoClient, ObjectId, ServerApiVersion } from 'mongodb';
import 'dotenv/config'

app.use(cors());
app.use(express.json())



const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.jzd13.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");


     const queriesCollections = client.db("SumMahBazaar").collection('queries');

     const recommendationsCollection = client.db("SumMahBazaar").collection("recommendations");


     app.post("/queries", async (req,res) => {
      const query = req.body;
      const result = await queriesCollections.insertOne(query)
      res.send(result);
     })

    
     app.get('/queries', async(req, res) => {
      const email = req.query.email;
      let result;

      if (email) {
        result = await queriesCollections.find({ userEmail: email }).toArray();  // get multiple data by email (http://localhost:3000/queries?email=mdmahfuzur320@gmail.com)
      } else {
        result = await queriesCollections.find().toArray();
      }

      res.send(result);
    });

     // get data by id
     app.get('/queries/:id', async(req,res) => {
         const id = req.params.id;
         const query= {_id : new ObjectId(id)};
         const result = await queriesCollections.findOne(query);
         res.send(result)
     })


     
     app.patch('/queries/:id', async(req,res) => {
       const id =req.params.id;
       const query = req.body;
       const filter= {_id : new ObjectId(id)};
       const updateDoc ={
         $set:query
       
       };
       const result =await queriesCollections.updateOne(filter,updateDoc);
       res.send(result)
     })

   app.delete('/queries/:id', async(req,res) => {
    const id = req.params.id;
    const filter = {_id : new ObjectId(id)};
    const result = await queriesCollections.deleteOne(filter);
    res.send(result);
   })


//recommendation 
            // post and increment
      app.post("/recommendations", async (req, res) => {
      const recommendation = req.body;

      const result = await recommendationsCollection.insertOne(recommendation);

      // Also increment the recommendationCount of the query
      const updateResult = await queriesCollections.updateOne(
        { _id: new ObjectId(recommendation.queryId) },
        { $inc: { recommendationCount: 1 } }
      );

      res.send({ inserted: result, updated: updateResult });
    });
    
    app.get("/recommendations/:queryId", async (req, res) => {
      const { queryId } = req.params;
      const result = await recommendationsCollection
        .find({ queryId })
        .sort({ date: -1 }) // latest first
        .toArray();
      res.send(result);
    });

     // found all recommendations

    app.get('/recommendations', async (req, res) => {
         const email = req.query.email;

       // recommendation for me
       let recommendations = {};

        if(email){
           const usersQueries = await queriesCollections.find({ userEmail: email }).toArray();
           const usersQueryId = usersQueries.map(q => q._id.toString()); 

          recommendations = await recommendationsCollection.find({
            queryId: { $in: usersQueryId },
            RecomUserEmail: { $ne: email }
          }).toArray(); 
          res.send(recommendations);
        }

       const cursor =    recommendationsCollection.find();  // recommendation for me
       const result= await cursor.toArray();
       res.send(result)
    })

    // delete the recommendations
      app.delete("/recommendations/:id", async (req,res) => {
        const id = req.params.id;
        const filter = {_id : new ObjectId(id)};

        const result = await recommendationsCollection.deleteOne(filter);

        const recommendation =  recommendationsCollection.findOne(filter);

       const decrementRecommendation = await queriesCollections.updateOne(
        { _id: new ObjectId(recommendation.queryId)},
        { $inc: { recommendationCount: -1 } }
    );

     res.send({deleted : result, updatedRecom : decrementRecommendation});
      })
 

    
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get('/', (req,res) => {
    res.send("Summah Server is Lunched")
})

app.listen(port, () => {
    console.log("SumMah is waiting", {port})
})