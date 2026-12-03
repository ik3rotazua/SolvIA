using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("Channels");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
