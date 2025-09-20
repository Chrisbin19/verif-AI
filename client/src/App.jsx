import { useState, useRef, useEffect } from 'react';
import { Container, Card, Form, Button, Spinner, Alert, ListGroup, ProgressBar } from 'react-bootstrap';

// The AI libraries 'tf' and 'mobilenet' are loaded from index.html and are available globally.

function App() {
  const [imageFile, setImageFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  
  // A ref to hold our AI model once it's loaded, so it persists between renders
  const modelRef = useRef(null);

  // This special function runs only once when the app starts to load our AI model
  useEffect(() => {
    async function loadModel() {
      // We check if the 'mobilenet' library from index.html is ready
      // This is important because the scripts load asynchronously
      if (!window.mobilenet) {
        setError("AI libraries are still loading. The 'Analyze' button will activate shortly.");
        setTimeout(loadModel, 1000); // Check again in 1 second
        return;
      }
      
      try {
        console.log("Loading AI model from Google servers...");
        const loadedModel = await window.mobilenet.load(); // This is the line that loads the model
        modelRef.current = loadedModel; // We store the loaded model in our ref
        console.log("Model loaded successfully!");
        setError(null); // Clear any loading messages
      } catch (err) {
        console.error("Failed to load model:", err);
        setError("Could not load the AI model. Please check your internet connection and refresh the page.");
      }
    }
    loadModel();
  }, []); // The empty array [] ensures this useEffect runs only once on component mount

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setResult(null); // Reset previous results when a new file is chosen
      setError(null);
    }
  };
  
  const handleAnalyzeClick = async () => {
    if (!imageFile) {
      setError("Please select an image file first.");
      return;
    }
    if (!modelRef.current) {
      setError("AI model is not loaded yet. Please wait for the button to become active.");
      return;
    }

    setIsLoading(true);
    setResult(null);
    setError(null);

    try {
      // The AI model needs an HTML image element to work with, so we create one from the user's file
      const imageElement = document.createElement('img');
      imageElement.src = URL.createObjectURL(imageFile);
      // We need to wait for the image to be fully loaded into the browser before we can analyze it
      await new Promise(resolve => imageElement.onload = resolve);
      
      // Here's the magic! The AI analyzes the image and gives us its top guesses (predictions).
      const predictions = await modelRef.current.classify(imageElement);
      
      // Our clever "fake detection" logic. Real photos are usually of common things.
      const realObjectKeywords = ['cat', 'dog', 'bird', 'car', 'person', 'man', 'woman', 'child', 'tree', 'flower', 'building', 'sky', 'animal', 'people', 'food', 'plant'];
      const topPrediction = predictions[0]?.className.toLowerCase() || '';
      
      let isFake = true; // We assume it's fake unless we find a common, real-world keyword
      for (const keyword of realObjectKeywords) {
        if (topPrediction.includes(keyword)) {
          isFake = false; // We found a real keyword, so it's likely a real photo
          break;
        }
      }
      
      setResult({
        predictions: predictions,
        isFake: isFake,
        topPrediction: topPrediction,
      });

    } catch (err) {
      console.error("Analysis failed:", err);
      setError("An error occurred during image analysis. The file might be corrupted.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container className="d-flex align-items-center justify-content-center" style={{ minHeight: '100vh', padding: '1rem' }}>
      <Card style={{ width: '40rem' }} className="shadow-lg">
        <Card.Header as="h3" className="text-center bg-dark text-white">
          Verif-AI: The Core AI Detector
        </Card.Header>
        <Card.Body>
          <Card.Title>Is Your Image Real or AI-Generated?</Card.Title>
          <Card.Text>
            This tool analyzes images for "unnatural" objects. A photo of a person classified as a "sculpture" or "illustration" is likely AI-generated.
          </Card.Text>
          
          <Form.Group controlId="formFile" className="mb-3">
            <Form.Label>Upload an image to check:</Form.Label>
            <Form.Control type="file" accept="image/png, image/jpeg" onChange={handleFileChange} />
          </Form.Group>
          
          <div className="d-grid">
            <Button 
              variant="primary" 
              size="lg" 
              onClick={handleAnalyzeClick} 
              disabled={isLoading || !modelRef.current} // Button is disabled while loading or if model hasn't loaded
            >
              {isLoading && <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />}
              {isLoading ? ' Analyzing...' : (modelRef.current ? 'Analyze Image' : 'Loading AI Model...')}
            </Button>
          </div>

          {error && <Alert variant={modelRef.current ? 'danger' : 'info'} className="mt-3">{error}</Alert>}

          {result && (
            <div className="mt-4">
              <h4>Analysis Result</h4>
              <Alert variant={result.isFake ? 'danger' : 'success'}>
                <Alert.Heading>
                  {result.isFake ? '🔴 Suspicious Image Detected (Likely AI-Generated)' : '✅ Looks Like a Real Photograph'}
                </Alert.Heading>
                <p>
                  The AI's top guess for this image is: <strong>{result.topPrediction}</strong>.
                  {result.isFake && " Since this is not a typical real-world object for a photo, we are flagging it as suspicious."}
                </p>
              </Alert>
              <ListGroup>
                <ListGroup.Item><strong>Top 3 AI Guesses:</strong></ListGroup.Item>
                {result.predictions.slice(0, 3).map((p, index) => (
                   <ListGroup.Item key={index} className="d-flex justify-content-between align-items-center">
                     {p.className}
                     <ProgressBar 
                       now={p.probability * 100} 
                       label={`${(p.probability * 100).toFixed(1)}%`} 
                       style={{width: '30%'}} 
                       variant="info" 
                     />
                   </ListGroup.Item>
                ))}
              </ListGroup>
            </div>
          )}
        </Card.Body>
        <Card.Footer className="text-muted text-center">
          A tool to promote digital literacy and fight misinformation.
        </Card.Footer>
      </Card>
    </Container>
  );
}

export default App;




