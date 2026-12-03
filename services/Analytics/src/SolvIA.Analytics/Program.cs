using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("Analytics");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
