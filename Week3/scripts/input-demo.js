const prompt = require('prompt');

// Start the prompt
prompt.start();

// Get two properties from the user: username and email
prompt.get(['username', 'email'], function (err, result) {
    if (err) {
      console.error('Error getting input:', err);
      process.exitCode = 1;
      return;
    }
    // Log the results.
    console.log('Command-line input received:');
    console.log('  username: ' + result.username);
    console.log('  email: ' + result.email);
    }
    );
