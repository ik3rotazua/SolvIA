using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("Evidence");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
