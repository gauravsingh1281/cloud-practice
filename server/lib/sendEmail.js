const sendEmail = async (email) => {
    await new Promise((resolve) => {
        setTimeout(resolve, 8000);
    });
    console.log(`Task completed : ${email}`);
}

export default sendEmail;